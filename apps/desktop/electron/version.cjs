// Version helpers for the update notice. Pure functions, shared with the unit tests.

const VERSION_RE = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/;

/**
 * Version from a release tag: "desktop-v3.1.0" (what .github/workflows/release-desktop.yml
 * publishes) or "v3.1.0" / "3.1.0". Returns null for anything else, e.g. a tag of another app.
 * @param {unknown} tag
 * @returns {string | null}
 */
function versionFromTag(tag) {
  if (typeof tag !== "string") return null;
  const match = tag.trim().match(/^(?:desktop-)?v?(\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.+-]+)?)$/);
  return match && VERSION_RE.test(match[1]) ? match[1] : null;
}

/**
 * Compares two semver versions. Returns a negative number if a < b, 0 if equal, positive if a > b.
 * Pre-releases sort before their release (3.1.0-beta.1 < 3.1.0). Build metadata is ignored.
 * Throws on an invalid version.
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
function compareVersions(a, b) {
  const pa = String(a).match(VERSION_RE);
  const pb = String(b).match(VERSION_RE);
  if (!pa || !pb) throw new Error(`Invalid version: ${!pa ? a : b}`);
  for (let i = 1; i <= 3; i++) {
    const diff = Number(pa[i]) - Number(pb[i]);
    if (diff !== 0) return diff;
  }
  const preA = pa[4];
  const preB = pb[4];
  if (!preA && !preB) return 0;
  if (!preA) return 1;
  if (!preB) return -1;
  const partsA = preA.split(".");
  const partsB = preB.split(".");
  for (let i = 0; i < Math.max(partsA.length, partsB.length); i++) {
    const x = partsA[i];
    const y = partsB[i];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    const xNum = /^\d+$/.test(x);
    const yNum = /^\d+$/.test(y);
    if (xNum && yNum) {
      const diff = Number(x) - Number(y);
      if (diff !== 0) return diff;
    } else if (xNum !== yNum) {
      return xNum ? -1 : 1;
    } else if (x !== y) {
      return x < y ? -1 : 1;
    }
  }
  return 0;
}

/**
 * True if the release `tag` names a version newer than `current`. False when either is unusable.
 * @param {unknown} tag
 * @param {string} current
 * @returns {boolean}
 */
function isNewerRelease(tag, current) {
  const latest = versionFromTag(tag);
  if (!latest || !VERSION_RE.test(String(current))) return false;
  return compareVersions(latest, current) > 0;
}

module.exports = { versionFromTag, compareVersions, isNewerRelease };
