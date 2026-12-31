const { app, BrowserWindow, nativeTheme, shell } = require("electron");
const path = require("path");
const { registerGitHubIpc } = require("./github.cjs");
const { registerAuthIpc } = require("./auth.cjs");
const { registerUpdateIpc } = require("./updates.cjs");
const { registerImageIpc } = require("./images.cjs");
const { installMenu } = require("./menu.cjs");
const { applySavedTheme } = require("./theme.cjs");

const isDev = process.env.NODE_ENV === "development" || !app.isPackaged;
const devUrl = "http://localhost:5173";
const iconPath = path.join(
  __dirname,
  isDev ? "../public/icon.png" : "../dist/icon.png"
);

function isAppUrl(url) {
  return isDev ? url.startsWith(devUrl) : url.startsWith("file://");
}

function createWindow() {
  const win = new BrowserWindow({
    // Match the page background (stone-100 / stone-950) so the window never flashes white in dark mode.
    backgroundColor: nativeTheme.shouldUseDarkColors ? "#0c0a09" : "#f5f5f4",
    width: 1220,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    title: "Portfolio Studio — Rahul A B",
    icon: iconPath,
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
  if (process.platform === "darwin" && isDev && app.dock) {
    app.dock.setIcon(iconPath);
  }
  // Only the app's own page may use the bridges.
  const isTrustedSender = (event) => isAppUrl(event.senderFrame?.url || "");
  registerGitHubIpc(isTrustedSender);
  registerAuthIpc(isTrustedSender);
  registerUpdateIpc(isTrustedSender);
  registerImageIpc(isTrustedSender);
  applySavedTheme();
  installMenu();
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
