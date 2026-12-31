// Update notice for Portfolio Studio, run in the Electron main process.
//
// On startup we ask GitHub (unauthenticated) for the latest release and compare its tag with the
// running version. There is no auto-update: macOS builds are unsigned, so the renderer only shows
// a banner that opens the release page in the browser. Any failure (offline, rate limit, odd tag)
// just means no banner. The Info menu's "Check for Updates…" (electron/menu.cjs) runs the same
// check on demand and also reports "up to date" and errors.

const { ipcMain, app } = require("electron");
const { versionFromTag, isNewerRelease } = require("./version.cjs");
const { notesToPlainText } = require("./notes.cjs");

const LATEST_RELEASE_API = "https://api.github.com/repos/klrab3490/portfolio/releases/latest";
const RELEASES_PAGE = "https://github.com/klrab3490/portfolio/releases/";
const TIMEOUT_MS = 10_000;

/**
 * Asks GitHub for the latest release and compares it with the running version.
 * @returns {Promise<
 *   | { status: "available", currentVersion: string, latestVersion: string, url: string, notes: string }
 *   | { status: "current", currentVersion: string, latestVersion: string | null, url: string }
 *   | { status: "error", currentVersion: string, message: string, url: string }
 * >}
 */
async function fetchUpdateStatus() {
  const currentVersion = app.getVersion();
  const fallback = RELEASES_PAGE + "latest";
  try {
    const res = await fetch(LATEST_RELEASE_API, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "Portfolio-Studio",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.status === 404) return { status: "current", currentVersion, latestVersion: null, url: fallback };
    if (!res.ok) {
      const message =
        res.status === 403 || res.status === 429
          ? "GitHub is limiting requests right now. Try again in a few minutes."
          : `GitHub answered HTTP ${res.status}.`;
      return { status: "error", currentVersion, message, url: fallback };
    }
    const release = await res.json();
    // Only ever link to this repo's release pages.
    const url =
      typeof release?.html_url === "string" && release.html_url.startsWith(RELEASES_PAGE) ? release.html_url : fallback;
    const latestVersion = versionFromTag(release?.tag_name);
    if (!release?.draft && !release?.prerelease && isNewerRelease(release?.tag_name, currentVersion)) {
      // Plain-text summary of the release notes (the release body), for the update dialog.
      return { status: "available", currentVersion, latestVersion, url, notes: notesToPlainText(release?.body) };
    }
    return { status: "current", currentVersion, latestVersion, url };
  } catch {
    return { status: "error", currentVersion, message: "Couldn't reach GitHub. Check your internet connection.", url: fallback };
  }
}

/** Startup check for the banner: only a newer release counts; anything else means no banner. */
async function checkForUpdate() {
  const result = await fetchUpdateStatus();
  if (result.status !== "available") return null;
  return { currentVersion: result.currentVersion, latestVersion: result.latestVersion, url: result.url };
}

function registerUpdateIpc(isTrustedSender) {
  const result = checkForUpdate();
  ipcMain.handle("updates:get", (event) => {
    if (!isTrustedSender(event)) throw new Error("Untrusted sender.");
    return result;
  });
}

module.exports = { registerUpdateIpc, fetchUpdateStatus, RELEASES_PAGE };
