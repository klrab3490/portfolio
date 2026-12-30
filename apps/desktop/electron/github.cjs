// GitHub connection for Portfolio Studio, run in the Electron main process.
//
// - Sign-in uses GitHub's OAuth device flow: the user approves a code in their browser.
//   github.com's OAuth endpoints don't allow browser (CORS) requests, so this must run here.
// - The access token never reaches the renderer. It is encrypted with the OS keychain
//   (Electron safeStorage) and kept in the app's user-data folder.
// - The renderer can only make read-only GET requests to api.github.com through `github:get`.

const { ipcMain, safeStorage, shell, app } = require("electron");
const fs = require("fs");
const path = require("path");

// repo: list and read private repos too. read:user + user:email: identify the user for the commit check.
const SCOPES = "repo read:user user:email";
const API = "https://api.github.com";

let token = null;
let persisted = false;
let pending = null; // { clientId, deviceCode, interval, expiresAt, cancelled }

function tokenFile() {
  return path.join(app.getPath("userData"), "github-token.bin");
}

// safeStorage's synchronous methods are deprecated since Electron 45 (removed in 46); the async
// ones use the same OS key stores and read tokens written by the old synchronous API.

async function loadToken() {
  try {
    if (!(await safeStorage.isAsyncEncryptionAvailable())) return;
    const file = tokenFile();
    if (!fs.existsSync(file)) return;
    const { result, shouldReEncrypt } = await safeStorage.decryptStringAsync(fs.readFileSync(file));
    token = result;
    persisted = true;
    // The OS key was rotated or upgraded: store the token again with the new key.
    if (shouldReEncrypt) await saveToken(result);
  } catch {
    token = null;
    persisted = false;
  }
}

async function saveToken(value) {
  token = value;
  persisted = false;
  // Without OS encryption (e.g. Linux with no keyring) keep the token in memory only.
  if (!(await safeStorage.isAsyncEncryptionAvailable())) return;
  const encrypted = await safeStorage.encryptStringAsync(value);
  // A disconnect while encrypting wins: don't write a token the user just removed.
  if (token !== value) return;
  fs.writeFileSync(tokenFile(), encrypted, { mode: 0o600 });
  persisted = true;
}

function clearToken() {
  token = null;
  persisted = false;
  try {
    fs.unlinkSync(tokenFile());
  } catch {
    // already gone
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function postForm(url, params) {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "Portfolio-Studio",
    },
    body: new URLSearchParams(params).toString(),
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    // non-JSON error page
  }
  if (!res.ok && !data) throw new Error(`GitHub responded with HTTP ${res.status}.`);
  return data || {};
}

function isValidClientId(value) {
  return typeof value === "string" && /^[A-Za-z0-9._-]{8,64}$/.test(value);
}

// Read-only API paths only: "/user", "/repos/owner/name/commits?author=x", ...
function isValidApiPath(value) {
  return (
    typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.includes("://") &&
    !value.includes("..") &&
    value.length < 2000
  );
}

function registerGitHubIpc(isTrustedSender) {
  const tokenLoaded = loadToken();

  const handle = (channel, fn) =>
    ipcMain.handle(channel, (event, ...args) => {
      if (!isTrustedSender(event)) throw new Error("Untrusted sender.");
      // Answer only once the saved token has been read, so the first status isn't "disconnected".
      return tokenLoaded.then(() => fn(...args));
    });

  handle("github:status", () => ({ connected: Boolean(token), persisted }));

  handle("github:start-sign-in", async (clientId) => {
    if (!isValidClientId(clientId)) throw new Error("That doesn't look like a GitHub OAuth App client ID.");
    if (pending) pending.cancelled = true;

    const data = await postForm("https://github.com/login/device/code", {
      client_id: clientId,
      scope: SCOPES,
    });
    if (data.error) {
      throw new Error(
        data.error === "device_flow_disabled"
          ? "Device flow is disabled for this OAuth App. Turn on \"Enable Device Flow\" in its GitHub settings."
          : data.error_description || data.error
      );
    }

    pending = {
      clientId,
      deviceCode: data.device_code,
      interval: Math.max(5, Number(data.interval) || 5),
      expiresAt: Date.now() + (Number(data.expires_in) || 900) * 1000,
      cancelled: false,
    };
    shell.openExternal(data.verification_uri);
    return { userCode: data.user_code, verificationUri: data.verification_uri };
  });

  handle("github:finish-sign-in", async () => {
    const flow = pending;
    if (!flow) throw new Error("No sign-in in progress.");

    while (!flow.cancelled && Date.now() < flow.expiresAt) {
      await sleep(flow.interval * 1000);
      if (flow.cancelled) break;

      const data = await postForm("https://github.com/login/oauth/access_token", {
        client_id: flow.clientId,
        device_code: flow.deviceCode,
        grant_type: "urn:ietf:params:oauth:grant-type:device_code",
      });

      if (data.access_token) {
        await saveToken(data.access_token);
        if (pending === flow) pending = null;
        return { connected: true, persisted };
      }
      if (data.error === "authorization_pending") continue;
      if (data.error === "slow_down") {
        flow.interval = Number(data.interval) || flow.interval + 5;
        continue;
      }
      if (pending === flow) pending = null;
      if (data.error === "access_denied") throw new Error("Sign-in was cancelled on GitHub.");
      if (data.error === "expired_token") throw new Error("The code expired. Start again.");
      throw new Error(data.error_description || data.error || "GitHub sign-in failed.");
    }

    if (pending === flow) pending = null;
    throw new Error(flow.cancelled ? "Sign-in cancelled." : "The code expired. Start again.");
  });

  handle("github:cancel-sign-in", () => {
    if (pending) pending.cancelled = true;
    pending = null;
  });

  // Token from "Sign in with GitHub" / "Link GitHub" (Supabase OAuth), so the import needs no
  // separate OAuth App. Stored exactly like a device-flow token.
  handle("github:set-token", async (value) => {
    if (typeof value !== "string" || !/^[A-Za-z0-9_]{20,255}$/.test(value)) {
      throw new Error("Invalid GitHub token.");
    }
    await saveToken(value);
    return { connected: true, persisted };
  });

  handle("github:disconnect", () => {
    clearToken();
    return { connected: false, persisted: false };
  });

  handle("github:get", async (apiPath) => {
    if (!isValidApiPath(apiPath)) throw new Error("Invalid GitHub API path.");
    if (!token) return { status: 401, data: { message: "Not connected to GitHub." }, link: null };

    const res = await fetch(API + apiPath, {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "User-Agent": "Portfolio-Studio",
        "X-GitHub-Api-Version": "2022-11-28",
      },
    });
    // A revoked or expired token: forget it so the UI asks to sign in again.
    if (res.status === 401) clearToken();

    let data = null;
    try {
      data = await res.json();
    } catch {
      // empty body
    }
    return { status: res.status, data, link: res.headers.get("link") };
  });
}

module.exports = { registerGitHubIpc };
