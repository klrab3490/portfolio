// "Connect with Supabase": fills in Studio's Supabase URL and publishable key by signing in to
// Supabase instead of copying them by hand. Runs in the main process.
//
// 1. Ask the website for the OAuth app's client ID (public; the website keeps the secret).
// 2. Open Supabase's authorize page (PKCE). Supabase redirects to the website, which forwards
//    the code to our loopback server (electron/auth.cjs, /supabase/callback).
// 3. Send code + verifier to the website, which returns a Management API access token.
// 4. List the user's projects; after they pick one, read its publishable (or anon) key.
//
// The access token stays in this process's memory, is never given to the renderer, and is
// dropped once the key has been read or after 10 minutes. Secret keys are never read out.

const { app, ipcMain } = require("electron");
const { waitForOAuthCallback, cancelOAuthFlow } = require("./auth.cjs");
const { createPkce, isProjectRef, projectUrl, pickPublicKey, summarizeProjects } = require("./supabase-connect-lib.cjs");

const SUPABASE_API = "https://api.supabase.com";
const DEFAULT_SITE = "https://rahulab.vercel.app";
const TOKEN_TTL_MS = 10 * 60 * 1000;

let session = null; // { token, expiresAt }

function siteUrl() {
  // Development builds may point at a local website (STUDIO_SITE_URL=http://localhost:3000).
  const override = !app.isPackaged ? process.env.STUDIO_SITE_URL : "";
  return (override || DEFAULT_SITE).replace(/\/+$/, "");
}

async function readJson(res) {
  return res.json().catch(() => ({}));
}

async function siteRequest(path, init) {
  let res;
  try {
    res = await fetch(`${siteUrl()}${path}`, { ...init, signal: AbortSignal.timeout(20_000) });
  } catch {
    throw new Error("Couldn't reach the portfolio website. Check your internet connection.");
  }
  const data = await readJson(res);
  if (!res.ok) throw new Error(data.error || `The website answered HTTP ${res.status}.`);
  return data;
}

function liveToken() {
  if (session && Date.now() < session.expiresAt) return session.token;
  session = null;
  throw new Error("The Supabase sign-in expired. Click Connect with Supabase again.");
}

async function managementGet(path) {
  const token = liveToken();
  let res;
  try {
    res = await fetch(`${SUPABASE_API}${path}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new Error("Couldn't reach Supabase. Check your internet connection.");
  }
  const data = await readJson(res);
  if (res.status === 401) {
    session = null;
    throw new Error("Supabase didn't accept the sign-in. Click Connect with Supabase again.");
  }
  if (res.status === 403) {
    throw new Error("The Supabase OAuth app isn't allowed to read this. Give it the projects:read and secrets:read permissions.");
  }
  if (!res.ok) throw new Error(data.message || `Supabase answered HTTP ${res.status}.`);
  return data;
}

/** Steps 1-4 up to the project list. */
async function connect() {
  session = null;
  const config = await siteRequest("/api/studio/supabase/config");
  const { verifier, challenge, state } = createPkce();

  const authorize = new URL(config.authorizeUrl);
  if (authorize.origin !== SUPABASE_API) throw new Error("The website sent an unexpected sign-in address.");
  authorize.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  }).toString();

  const result = await waitForOAuthCallback(authorize.toString(), {
    callbackPath: "/supabase/callback",
    label: "Supabase sign-in",
  });
  if ("error" in result) throw new Error(result.error);
  if (result.state !== state) throw new Error("The Supabase sign-in didn't match this request. Try again.");

  const { accessToken, expiresIn } = await siteRequest("/api/studio/supabase/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code: result.code, codeVerifier: verifier }),
  });
  if (typeof accessToken !== "string" || !accessToken) throw new Error("The website didn't return a Supabase token.");
  const ttl = Math.min(TOKEN_TTL_MS, typeof expiresIn === "number" ? expiresIn * 1000 : TOKEN_TTL_MS);
  session = { token: accessToken, expiresAt: Date.now() + ttl };

  const projects = summarizeProjects(await managementGet("/v1/projects"));
  if (projects.length === 0) {
    session = null;
    throw new Error("No Supabase projects were shared with Portfolio Studio.");
  }
  return projects;
}

/** Reads the chosen project's URL and public key, then forgets the token. */
async function projectConfig(ref) {
  if (!isProjectRef(ref)) throw new Error("Unknown project.");
  try {
    const key = pickPublicKey(await managementGet(`/v1/projects/${ref}/api-keys?reveal=false`));
    if (!key) throw new Error("This project has no publishable or anon key. Create one in Supabase → Project Settings → API Keys.");
    return { url: projectUrl(ref), key };
  } finally {
    session = null;
  }
}

function registerSupabaseConnectIpc(isTrustedSender) {
  const handle = (channel, fn) =>
    ipcMain.handle(channel, (event, ...args) => {
      if (!isTrustedSender(event)) throw new Error("Untrusted sender.");
      return fn(...args);
    });

  handle("supabase:connect", () => connect());
  handle("supabase:project-config", (ref) => projectConfig(ref));
  handle("supabase:cancel", () => {
    session = null;
    cancelOAuthFlow();
  });
}

module.exports = { registerSupabaseConnectIpc };
