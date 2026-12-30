import type { Project } from "./projects";

export const ALL = "All";

/** "All" first, then categories in the order they first appear (projects arrive featured-first). */
export function projectCategories(projects: Pick<Project, "category">[]): string[] {
  const set = new Set<string>([ALL]);
  for (const project of projects) {
    if (project.category) set.add(project.category);
  }
  return Array.from(set);
}

export function filterProjects<T extends Pick<Project, "category" | "title" | "tagline" | "description" | "tech_stack">>(
  projects: T[],
  category: string,
  query: string
): T[] {
  const q = query.trim().toLowerCase();
  return projects.filter((project) => {
    const matchesCategory = category === ALL || project.category === category;
    const matchesQuery =
      !q ||
      project.title.toLowerCase().includes(q) ||
      project.tagline.toLowerCase().includes(q) ||
      project.description.toLowerCase().includes(q) ||
      project.tech_stack.some((t) => t.toLowerCase().includes(q));
    return matchesCategory && matchesQuery;
  });
}

/**
 * Only Supabase-hosted and local images go through next/image optimization (see next.config.ts).
 * Local paths with spaces or symbols (e.g. "ESP32 CAM + Arduino UNO.png") break the optimizer's
 * URL handling, so those are served as-is.
 */
export function isOptimizableImage(src: string): boolean {
  if (src.startsWith("/")) return /^\/[\w\-./]+$/.test(src);
  try {
    const { protocol, hostname } = new URL(src);
    return protocol === "https:" && hostname.endsWith(".supabase.co");
  } catch {
    return false;
  }
}
