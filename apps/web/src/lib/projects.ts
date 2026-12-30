import { cache } from "react";
import { getSupabaseClient } from "./supabase";

export type { Project } from "@portfolio/shared";
import type { Project } from "@portfolio/shared";

const COLUMNS =
  "id, slug, title, tagline, description, category, tech_stack, image_url, github_url, live_url, featured, sort_order, is_published, year";

/** Published projects, featured first. Deduplicated per request with React's cache(). */
export const fetchPublishedProjects = cache(async (): Promise<{
  projects: Project[];
  source: "supabase" | "unconfigured";
}> => {
  const supabase = getSupabaseClient();
  // No Supabase env (e.g. CI builds): show no projects rather than bundled data.
  if (!supabase) {
    return { projects: [], source: "unconfigured" };
  }

  const { data, error } = await supabase
    .from("projects")
    .select(COLUMNS)
    .eq("is_published", true)
    .order("featured", { ascending: false })
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Failed to load projects from Supabase:", error.message);
    return { projects: [], source: "supabase" };
  }

  // An empty result is real: the admin may have unpublished everything.
  return { projects: data ?? [], source: "supabase" };
});

export async function fetchProjectBySlug(slug: string): Promise<Project | null> {
  const { projects } = await fetchPublishedProjects();
  return projects.find((p) => p.slug === slug) ?? null;
}
