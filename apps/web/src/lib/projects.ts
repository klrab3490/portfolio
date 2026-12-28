import { getSupabaseClient } from "./supabase";

export interface Project {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  category: string;
  tech_stack: string[];
  image_url: string | null;
  github_url: string | null;
  live_url: string | null;
  featured: boolean;
  sort_order: number;
  is_published: boolean;
  year: string;
}

export async function fetchPublishedProjects(): Promise<{
  projects: Project[];
  source: "supabase" | "unconfigured";
}> {
  const supabase = getSupabaseClient();
  // No Supabase env (e.g. CI builds): show no projects rather than bundled data.
  if (!supabase) {
    return { projects: [], source: "unconfigured" };
  }

  const { data, error } = await supabase
    .from("projects")
    .select(
      "id, slug, title, tagline, description, category, tech_stack, image_url, github_url, live_url, featured, sort_order, is_published, year"
    )
    .eq("is_published", true)
    .order("featured", { ascending: false })
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Failed to load projects from Supabase:", error.message);
    return { projects: [], source: "supabase" };
  }

  // An empty result is real: the admin may have unpublished everything.
  return { projects: (data ?? []) as Project[], source: "supabase" };
}
