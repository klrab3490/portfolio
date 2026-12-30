// Update notice for Portfolio Studio, run in the Electron main process.
//
// On startup we ask GitHub (unauthenticated) for the latest release and compare its tag with the
// running version. There is no auto-update: macOS builds are unsigned, so the renderer only shows
// a banner that opens the release page in the browser. Any failure (offline, rate limit, odd tag)
// just means no banner.

const { ipcMain, app } = require("electron");
const { versionFromTag, isNewerRelease } = require("./version.cjs");

const LATEST_RELEASE_API = "https://api.github.com/repos/klrab3490/portfolio/releases/latest";
const RELEASES_PAGE = "https://github.com/klrab3490/portfolio/releases/";
const TIMEOUT_MS = 10_000;

/** @returns {Promise<{ currentVersion: string, latestVersion: string, url: string } | null>} */
async function checkForUpdate() {
  try {
    const res = await fetch(LATEST_RELEASE_API, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "Portfolio-Studio",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const release = await res.json();
    const currentVersion = app.getVersion();
    if (release?.draft || release?.prerelease) return null;
    if (!isNewerRelease(release?.tag_name, currentVersion)) return null;
    // Only ever link to this repo's release pages.
    const url =
      typeof release.html_url === "string" && release.html_url.startsWith(RELEASES_PAGE)
        ? release.html_url
        : RELEASES_PAGE + "latest";
    return { currentVersion, latestVersion: versionFromTag(release.tag_name), url };
  } catch {
    return null;
  }
}

function registerUpdateIpc(isTrustedSender) {
  const result = checkForUpdate();
  ipcMain.handle("updates:get", (event) => {
    if (!isTrustedSender(event)) throw new Error("Untrusted sender.");
    return result;
  });
}

module.exports = { registerUpdateIpc };
