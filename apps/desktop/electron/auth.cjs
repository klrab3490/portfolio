// Studio sign-in helpers, run in the Electron main process.
//
// 1. Sign in with GitHub (Supabase OAuth, PKCE): the renderer gets the authorize URL from
//    supabase-js; we open it in the system browser and catch the redirect on a loopback
//    server (http://127.0.0.1:47823/auth/callback), then hand the one-time code back.
//    The code is useless without the PKCE verifier, which stays in the renderer.
// 2. "Remember on this computer": email + password encrypted with the OS keychain
//    (Electron safeStorage) in the app's user-data folder.

const { ipcMain, safeStorage, shell, app, BrowserWindow } = require("electron");
const http = require("http");
const fs = require("fs");
const path = require("path");

const CALLBACK_PORT = 47823;
const CALLBACK_PATH = "/auth/callback";
const CALLBACK_URL = `http://127.0.0.1:${CALLBACK_PORT}${CALLBACK_PATH}`;
const TIMEOUT_MS = 5 * 60 * 1000;

let activeFlow = null; // { server, timer, reject }

function closeServer(server) {
  server.close();
  // Drop kept-alive browser connections so a later request can't reach this old server.
  server.closeAllConnections?.();
}

function finishFlow() {
  if (!activeFlow) return;
  clearTimeout(activeFlow.timer);
  closeServer(activeFlow.server);
  activeFlow = null;
}

function page(title, message) {
  return `<!doctype html><meta charset="utf-8"><title>${title}</title>
<body style="font-family:-apple-system,system-ui,sans-serif;display:grid;place-items:center;height:100vh;margin:0;background:#f5f5f4;color:#1c1917">
<div style="text-align:center"><h1 style="font-size:20px">${title}</h1><p style="color:#57534e">${message}</p></div></body>`;
}

function focusApp() {
  const win = BrowserWindow.getAllWindows()[0];
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.focus();
}

/** Opens `authorizeUrl` in the browser and resolves with the code (or error) from the redirect. */
function waitForOAuthCallback(authorizeUrl) {
  let parsed;
  try {
    parsed = new URL(authorizeUrl);
  } catch {
    throw new Error("Invalid sign-in URL.");
  }
  if (parsed.protocol !== "https:" && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") {
    throw new Error("Invalid sign-in URL.");
  }

  // A newer sign-in replaces an unfinished one.
  if (activeFlow) {
    activeFlow.reject(new Error("Sign-in cancelled."));
    finishFlow();
  }

  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url || "/", CALLBACK_URL);
      if (url.pathname !== CALLBACK_PATH) {
        res.writeHead(404).end();
        return;
      }
      // Only the sign-in this server was started for may finish it.
      if (activeFlow?.server !== server) {
        res.writeHead(410, { Connection: "close" }).end();
        closeServer(server);
        return;
      }
      const code = url.searchParams.get("code");
      const error = url.searchParams.get("error_description") || url.searchParams.get("error");
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", Connection: "close" });
      res.end(
        code
          ? page("Signed in", "You can close this tab and return to Portfolio Studio.")
          : page("Sign-in failed", "Return to Portfolio Studio for details.")
      );
      finishFlow();
      focusApp();
      if (code) resolve({ code });
      else resolve({ error: error || "GitHub sign-in failed." });
    });

    server.on("error", (err) => {
      if (activeFlow?.server === server) activeFlow = null;
      reject(
        new Error(
          err.code === "EADDRINUSE"
            ? `Port ${CALLBACK_PORT} is in use by another program, so GitHub sign-in can't finish. Close it and try again.`
            : `Couldn't start GitHub sign-in: ${err.message}`
        )
      );
    });

    server.listen(CALLBACK_PORT, "127.0.0.1", () => {
      activeFlow = {
        server,
        reject,
        timer: setTimeout(() => {
          reject(new Error("GitHub sign-in timed out. Try again."));
          finishFlow();
        }, TIMEOUT_MS),
      };
      shell.openExternal(authorizeUrl);
    });
  });
}

// ---- Remembered login ----

function loginFile() {
  return path.join(app.getPath("userData"), "saved-login.bin");
}

function getSavedLogin() {
  try {
    if (!safeStorage.isEncryptionAvailable()) return null;
    const file = loginFile();
    if (!fs.existsSync(file)) return null;
    const value = JSON.parse(safeStorage.decryptString(fs.readFileSync(file)));
    return typeof value?.email === "string" && typeof value?.password === "string" ? value : null;
  } catch {
    return null;
  }
}

function setSavedLogin(login) {
  if (typeof login?.email !== "string" || typeof login?.password !== "string") {
    throw new Error("Invalid login.");
  }
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error("This system has no secure keychain, so the login can't be remembered.");
  }
  const data = JSON.stringify({ email: login.email, password: login.password });
  fs.writeFileSync(loginFile(), safeStorage.encryptString(data), { mode: 0o600 });
  return true;
}

function clearSavedLogin() {
  try {
    fs.unlinkSync(loginFile());
  } catch {
    // already gone
  }
}

function registerAuthIpc(isTrustedSender) {
  const handle = (channel, fn) =>
    ipcMain.handle(channel, (event, ...args) => {
      if (!isTrustedSender(event)) throw new Error("Untrusted sender.");
      return fn(...args);
    });

  handle("auth:callback-url", () => CALLBACK_URL);
  handle("auth:oauth", (authorizeUrl) => waitForOAuthCallback(authorizeUrl));
  handle("auth:oauth-cancel", () => {
    if (activeFlow) {
      activeFlow.reject(new Error("Sign-in cancelled."));
      finishFlow();
    }
  });
  handle("auth:keychain-available", () => safeStorage.isEncryptionAvailable());
  handle("auth:saved-login-get", () => getSavedLogin());
  handle("auth:saved-login-set", (login) => setSavedLogin(login));
  handle("auth:saved-login-clear", () => clearSavedLogin());
}

module.exports = { registerAuthIpc };
