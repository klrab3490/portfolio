import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@portfolio/shared";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Every Supabase read is tagged, so POST /api/revalidate can refresh all project pages at once. */
export const PROJECTS_TAG = "projects";

export function getSupabaseClient(): SupabaseClient<Database> | null {
  if (!supabaseUrl || !supabaseKey) {
    return null;
  }

  return createClient<Database>(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
    },
    global: {
      fetch: (input, init) =>
        fetch(input, { ...init, next: { tags: [PROJECTS_TAG], revalidate: 300 } }),
    },
  });
}
