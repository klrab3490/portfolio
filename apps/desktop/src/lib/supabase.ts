import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const STORAGE_URL_KEY = "portfolio_studio_supabase_url";
const STORAGE_KEY_KEY = "portfolio_studio_supabase_key";

export function getSavedSupabaseConfig(): { url: string; key: string } {
  // Env values are a dev-only convenience. Packaged builds never embed them:
  // the connection is entered on the studio's connection screen and kept in localStorage.
  const envUrl = import.meta.env.DEV ? import.meta.env.VITE_SUPABASE_URL || "" : "";
  const envKey = import.meta.env.DEV
    ? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || ""
    : "";

  return {
    url: localStorage.getItem(STORAGE_URL_KEY) || envUrl,
    key: localStorage.getItem(STORAGE_KEY_KEY) || envKey,
  };
}

export function saveSupabaseConfig(url: string, key: string) {
  localStorage.setItem(STORAGE_URL_KEY, url.trim());
  localStorage.setItem(STORAGE_KEY_KEY, key.trim());
}

export function createDesktopSupabaseClient(
  url: string,
  key: string
): SupabaseClient | null {
  const trimmedUrl = url.trim();
  const trimmedKey = key.trim();
  if (!trimmedUrl || !trimmedKey) return null;

  try {
    const { protocol } = new URL(trimmedUrl);
    if (protocol !== "https:" && protocol !== "http:") return null;
    return createClient(trimmedUrl, trimmedKey);
  } catch {
    // Invalid saved config: return null so the app shows the connection screen instead of crashing.
    return null;
  }
}

/**
 * Checks that the URL points at a Supabase project and the key is accepted,
 * before the connection is saved. Uses the public Auth settings endpoint.
 */
export async function verifySupabaseConnection(
  url: string,
  key: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const base = url.trim().replace(/\/+$/, "");
  try {
    const res = await fetch(`${base}/auth/v1/settings`, {
      headers: { apikey: key.trim() },
    });
    if (res.ok) return { ok: true };
    if (res.status === 401 || res.status === 403) {
      return { ok: false, error: "Supabase rejected this key. Check the Publishable / Anon key." };
    }
    return {
      ok: false,
      error: `This URL doesn't look like a Supabase project (HTTP ${res.status}).`,
    };
  } catch {
    return {
      ok: false,
      error: "Couldn't reach this URL. Check the Project URL and your internet connection.",
    };
  }
}
