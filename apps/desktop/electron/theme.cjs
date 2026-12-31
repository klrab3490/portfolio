// Theme preference: System (default), Light or Dark, chosen in View → Theme.
//
// nativeTheme.themeSource drives everything: Chromium's prefers-color-scheme (so the page's
// dark: styles follow it), native dialogs, menus and the title bar. The choice is saved in
// userData so the next launch opens in the right theme.

const { app, nativeTheme } = require("electron");
const fs = require("fs");
const path = require("path");

const THEMES = ["system", "light", "dark"];

function prefsFile() {
  return path.join(app.getPath("userData"), "preferences.json");
}

function readPrefs() {
  try {
    return JSON.parse(fs.readFileSync(prefsFile(), "utf8")) || {};
  } catch {
    return {};
  }
}

function getTheme() {
  const theme = readPrefs().theme;
  return THEMES.includes(theme) ? theme : "system";
}

function setTheme(theme) {
  if (!THEMES.includes(theme)) return;
  nativeTheme.themeSource = theme;
  try {
    fs.writeFileSync(prefsFile(), JSON.stringify({ ...readPrefs(), theme }, null, 2));
  } catch {
    // not saved: the choice still applies until Studio quits
  }
}

/** Applies the saved theme (System on first launch). Call before creating the window. */
function applySavedTheme() {
  nativeTheme.themeSource = getTheme();
}

module.exports = { THEMES, getTheme, setTheme, applySavedTheme };
