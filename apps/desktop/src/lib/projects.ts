export interface ProjectRow {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  category: string;
  tech_stack: string[];
  image_url: string | null;
  image_path: string | null;
  github_url: string | null;
  live_url: string | null;
  featured: boolean;
  sort_order: number;
  is_published: boolean;
  year: string;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
