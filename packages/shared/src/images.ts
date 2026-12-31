/**
 * GitHub file links open GitHub's page for the file, not the image. Turn them into the direct
 * raw.githubusercontent.com address so <img> can load them. Anything else comes back unchanged.
 *
 *   https://github.com/owner/repo/blob/main/docs/shot.png  → https://raw.githubusercontent.com/owner/repo/main/docs/shot.png
 *   https://github.com/owner/repo/raw/main/docs/shot.png   → (same)
 *   https://github.com/owner/repo/blob/main/shot.png?raw=true → (same, query dropped)
 *
 * Only public repositories work: GitHub won't serve a private repo's files to visitors.
 */
export function toRawGitHubUrl(src: string): string {
  const value = src.trim();
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return src;
  }
  if (url.protocol !== "https:" || (url.hostname !== "github.com" && url.hostname !== "www.github.com")) return src;

  const parts = url.pathname.split("/").filter(Boolean);
  // owner / repo / (blob|raw) / ref / ...path
  if (parts.length < 5 || (parts[2] !== "blob" && parts[2] !== "raw")) return src;
  const [owner, repo, , ...rest] = parts;
  return `https://raw.githubusercontent.com/${owner}/${repo}/${rest.join("/")}`;
}
