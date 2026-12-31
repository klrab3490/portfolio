// The user's portfolio website, used to preview covers stored as site paths (e.g.
// "/projects/janitor-bot.jpg"), which the website serves from its public/ folder.
// Each user enters their own; kept in localStorage like the Supabase connection.

import { toRawGitHubUrl } from "@portfolio/shared";

const SITE_URL_KEY = "portfolio_studio_site_url";

/** "https://example.com" from what the user typed, or "" if it isn't an http(s) URL. */
export function normalizeSiteUrl(value: string): string {
  const raw = value.trim();
  if (!raw) return "";
  // Another scheme (ftp:, file:, javascript:...) is not a website.
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) && !/^https?:\/\//i.test(raw)) return "";
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    const host = url.hostname;
    if (host !== "localhost" && !host.includes(".")) return "";
    return url.origin;
  } catch {
    return "";
  }
}

export function getSiteUrl(): string {
  try {
    return localStorage.getItem(SITE_URL_KEY) || "";
  } catch {
    return "";
  }
}

export function saveSiteUrl(value: string): string {
  const url = normalizeSiteUrl(value);
  try {
    if (url) localStorage.setItem(SITE_URL_KEY, url);
    else localStorage.removeItem(SITE_URL_KEY);
  } catch {
    // storage unavailable: previews of site paths just won't load
  }
  return url;
}

export type ResolvedImage =
  | { kind: "url"; url: string }
  | { kind: "needs-site"; path: string }
  | { kind: "invalid" };

/** Where a cover's image_url can be loaded from inside Studio. */
export function resolveImageUrl(src: string, siteUrl: string): ResolvedImage {
  const value = src.trim();
  if (/^https?:\/\//i.test(value)) return { kind: "url", url: toRawGitHubUrl(value) };
  if (value.startsWith("/") && !value.startsWith("//")) {
    if (!siteUrl) return { kind: "needs-site", path: value };
    // Encode spaces and the like, as the website does for odd file names.
    return { kind: "url", url: `${siteUrl}${encodeURI(value).replaceAll("+", "%2B")}` };
  }
  return { kind: "invalid" };
}

/** True for files already in a Supabase Storage bucket (nothing to copy). */
export function isStorageUrl(src: string): boolean {
  try {
    const url = new URL(src.trim());
    return url.hostname.endsWith(".supabase.co") && url.pathname.includes("/storage/v1/object/");
  } catch {
    return false;
  }
}
