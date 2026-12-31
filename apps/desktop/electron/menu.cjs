// Portfolio Studio's menu bar: the standard menus (View adds Theme: System / Light / Dark) plus an Info menu with the running version,
// Check for Updates…, and links to the release notes. "About" and "Check for Updates…" also sit
// in the app menu on macOS, where Mac apps usually put them.

const { app, dialog, Menu, shell, BrowserWindow } = require("electron");
const { fetchUpdateStatus, RELEASES_PAGE } = require("./updates.cjs");
const { getTheme, setTheme } = require("./theme.cjs");

const REPO = "https://github.com/klrab3490/portfolio";
const isMac = process.platform === "darwin";

let checking = false;

/** Runs the update check and reports the result in a native dialog. */
async function checkForUpdatesInteractive() {
  if (checking) return;
  checking = true;
  const win = BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0];
  const show = (options) => (win ? dialog.showMessageBox(win, options) : dialog.showMessageBox(options));
  try {
    const result = await fetchUpdateStatus();
    if (result.status === "available") {
      const { response } = await show({
        type: "info",
        buttons: ["Download", "Later"],
        defaultId: 0,
        cancelId: 1,
        message: `Portfolio Studio ${result.latestVersion} is available`,
        detail:
          (result.notes ? `What's new:\n\n${result.notes}\n\n` : "") +
          `You have ${result.currentVersion}. Download the new version from GitHub and install it over this one.`,
      });
      if (response === 0) shell.openExternal(result.url);
    } else if (result.status === "current") {
      await show({
        type: "info",
        buttons: ["OK"],
        message: "Portfolio Studio is up to date",
        detail: `You have the latest version, ${result.currentVersion}.`,
      });
    } else {
      const { response } = await show({
        type: "warning",
        buttons: ["Open Releases Page", "OK"],
        defaultId: 1,
        cancelId: 1,
        message: "Couldn't check for updates",
        detail: `${result.message}\n\nYou have version ${result.currentVersion}.`,
      });
      if (response === 0) shell.openExternal(RELEASES_PAGE);
    }
  } finally {
    checking = false;
  }
}

function buildMenu() {
  const version = app.getVersion();
  const checkItem = { label: "Check for Updates…", click: () => void checkForUpdatesInteractive() };

  const template = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: "about" },
              checkItem,
              { type: "separator" },
              { role: "services" },
              { type: "separator" },
              { role: "hide" },
              { role: "hideOthers" },
              { role: "unhide" },
              { type: "separator" },
              { role: "quit" },
            ],
          },
        ]
      : []),
    { role: "fileMenu" },
    { role: "editMenu" },
    {
      label: "View",
      submenu: [
        {
          label: "Theme",
          submenu: [
            ["system", "System"],
            ["light", "Light"],
            ["dark", "Dark"],
          ].map(([value, label]) => ({
            label,
            type: "radio",
            checked: getTheme() === value,
            click: () => setTheme(value),
          })),
        },
        { type: "separator" },
        { role: "reload" },
        { role: "forceReload" },
        { role: "toggleDevTools" },
        { type: "separator" },
        { role: "resetZoom" },
        { role: "zoomIn" },
        { role: "zoomOut" },
        { type: "separator" },
        { role: "togglefullscreen" },
      ],
    },
    { role: "windowMenu" },
    {
      label: "Info",
      submenu: [
        { label: `Portfolio Studio ${version}`, enabled: false },
        { label: `Electron ${process.versions.electron} · Chromium ${process.versions.chrome}`, enabled: false },
        { type: "separator" },
        checkItem,
        { label: `What's New in ${version}`, click: () => shell.openExternal(`${RELEASES_PAGE}tag/desktop-v${version}`) },
        { label: "All Releases", click: () => shell.openExternal(RELEASES_PAGE) },
        { type: "separator" },
        { label: "Report an Issue", click: () => shell.openExternal(`${REPO}/issues/new`) },
        ...(isMac ? [] : [{ type: "separator" }, { role: "about" }]),
      ],
    },
  ];
  return Menu.buildFromTemplate(template);
}

function installMenu() {
  app.setAboutPanelOptions({
    applicationName: "Portfolio Studio",
    applicationVersion: app.getVersion(),
    version: `Electron ${process.versions.electron}`,
    website: REPO,
  });
  Menu.setApplicationMenu(buildMenu());
}

module.exports = { installMenu, checkForUpdatesInteractive };
