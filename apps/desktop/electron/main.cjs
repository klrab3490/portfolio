const { app, BrowserWindow, shell } = require("electron");
const path = require("path");
const { registerGitHubIpc } = require("./github.cjs");

const isDev = process.env.NODE_ENV === "development" || !app.isPackaged;
const devUrl = "http://localhost:5173";

function isAppUrl(url) {
  return isDev ? url.startsWith(devUrl) : url.startsWith("file://");
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1220,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    title: "Portfolio Studio — Rahul A B",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(__dirname, "preload.cjs"),
    },
  });

  function isExternalHttpUrl(url) {
    try {
      const { protocol } = new URL(url);
      return protocol === "https:" || protocol === "http:";
    } catch {
      return false;
    }
  }

  // Open links (e.g. target=_blank) in the system browser, never in a new Electron window.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isExternalHttpUrl(url)) shell.openExternal(url);
    return { action: "deny" };
  });

  // Keep the app window on the app itself.
  win.webContents.on("will-navigate", (event, url) => {
    if (isAppUrl(url)) return;
    event.preventDefault();
    if (isExternalHttpUrl(url)) shell.openExternal(url);
  });

  if (isDev) {
    win.loadURL(devUrl);
  } else {
    win.loadFile(path.join(__dirname, "../dist/index.html"));
  }
}

app.whenReady().then(() => {
  // Only the app's own page may use the GitHub bridge.
  registerGitHubIpc((event) => isAppUrl(event.senderFrame?.url || ""));
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
