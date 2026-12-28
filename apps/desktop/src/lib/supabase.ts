import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const STORAGE_URL_KEY = "portfolio_studio_supabase_url";
const STORAGE_KEY_KEY = "portfolio_studio_supabase_key";

export function getSavedSupabaseConfig(): { url: string; key: string } {
  const envUrl = import.meta.env.VITE_SUPABASE_URL || "";
  const envKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "";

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
  if (!url.trim() || !key.trim()) return null;
  return createClient(url.trim(), key.trim());
}
