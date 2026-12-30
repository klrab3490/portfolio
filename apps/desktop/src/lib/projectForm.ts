import { slugify, type ProjectRow } from "./projects";

export interface ProjectForm {
  id: string;
  title: string;
  slug: string;
  tagline: string;
  description: string;
  category: string;
  techStackInput: string;
  image_url: string;
  image_path: string;
  github_url: string;
  live_url: string;
  featured: boolean;
  sort_order: number;
  is_published: boolean;
  year: string;
}

export function emptyForm(sortOrder = 0): ProjectForm {
  return {
    id: "",
    title: "",
    slug: "",
    tagline: "",
    description: "",
    category: "Web",
    techStackInput: "",
    image_url: "",
    image_path: "",
    github_url: "",
    live_url: "",
    featured: false,
    sort_order: sortOrder,
    is_published: true,
    year: String(new Date().getFullYear()),
  };
}

export function formFromProject(p: ProjectRow): ProjectForm {
  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    tagline: p.tagline || "",
    description: p.description || "",
    category: p.category || "Web",
    techStackInput: (p.tech_stack || []).join(", "),
    image_url: p.image_url || "",
    image_path: p.image_path || "",
    github_url: p.github_url || "",
    live_url: p.live_url || "",
    featured: p.featured,
    sort_order: p.sort_order,
    is_published: p.is_published,
    year: p.year || String(new Date().getFullYear()),
  };
}

export function payloadFromForm(form: ProjectForm): Omit<ProjectRow, "id"> {
  return {
    title: form.title.trim(),
    slug: (form.slug || slugify(form.title)).trim(),
    tagline: form.tagline.trim(),
    description: form.description.trim(),
    category: form.category.trim() || "Web",
    tech_stack: form.techStackInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    image_url: form.image_url.trim() || null,
    image_path: form.image_path.trim() || null,
    github_url: form.github_url.trim() || null,
    live_url: form.live_url.trim() || null,
    featured: form.featured,
    sort_order: Number(form.sort_order) || 0,
    is_published: form.is_published,
    year: form.year.trim() || String(new Date().getFullYear()),
  };
}
