"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, ExternalLink, Github, Search } from "lucide-react";
import type { Project } from "@/lib/projects";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// Only Supabase-hosted images go through next/image optimization (see remotePatterns in next.config.ts).
// Any other URL pasted in the studio is served as-is so it still renders.
function isOptimizableImage(src: string): boolean {
  if (src.startsWith("/")) return true;
  try {
    const { protocol, hostname } = new URL(src);
    return protocol === "https:" && hostname.endsWith(".supabase.co");
  } catch {
    return false;
  }
}

// Shown when a project has no image yet (e.g. a fresh GitHub import), so no card is ever blank.
function FallbackCover({ project }: { project: Project }) {
  return (
    <div className="relative flex h-full flex-col justify-end overflow-hidden bg-[#1b1714] p-5">
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-6 right-3 select-none text-7xl font-extrabold tracking-tighter text-accent/10"
      >
        {project.category}
      </span>
      <span className="font-mono text-[11px] uppercase tracking-wider text-accent">
        {project.category} · {project.year}
      </span>
      <span className="mt-1 line-clamp-2 text-xl font-bold leading-tight tracking-tight text-[#f8f6f2]">
        {project.title}
      </span>
    </div>
  );
}

interface ProjectGridProps {
  projects: Project[];
  showSearch?: boolean;
}

export function ProjectGrid({ projects, showSearch = false }: ProjectGridProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [query, setQuery] = useState("");

  const categories = useMemo(() => {
    const set = new Set<string>(["All"]);
    for (const project of projects) {
      if (project.category) set.add(project.category);
    }
    return Array.from(set);
  }, [projects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((project) => {
      const matchesCategory =
        selectedCategory === "All" || project.category === selectedCategory;
      const matchesQuery =
        !q ||
        project.title.toLowerCase().includes(q) ||
        project.tagline.toLowerCase().includes(q) ||
        project.description.toLowerCase().includes(q) ||
        project.tech_stack.some((t) => t.toLowerCase().includes(q));
      return matchesCategory && matchesQuery;
    });
  }, [projects, selectedCategory, query]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter projects by category">
          {categories.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={cn(
                  "rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors duration-150",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                {category}
              </button>
            );
          })}
        </div>

        {showSearch && (
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects or tech..."
              className="pl-9"
              aria-label="Search projects"
            />
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
          <p className="text-sm text-muted-foreground">
            No projects match that filter yet.
          </p>
        </div>
      ) : (
        <motion.div layout className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
          {filtered.map((project, index) => (
            <motion.article
              key={project.id}
              layout
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
              whileHover={{ y: -4 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                duration: 0.4,
                ease: [0.22, 1, 0.36, 1],
                delay: Math.min(index * 0.05, 0.25),
                y: { type: "spring", stiffness: 320, damping: 24 },
                layout: { type: "spring", stiffness: 380, damping: 32 },
              }}
              className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-[border-color,box-shadow] duration-300 hover:border-accent/40 hover:shadow-xl hover:shadow-foreground/[0.06]"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-secondary">
                {project.image_url ? (
                  <Image
                    src={project.image_url}
                    alt={project.title}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    unoptimized={!isOptimizableImage(project.image_url)}
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                ) : (
                  <FallbackCover project={project} />
                )}
                {project.live_url && (
                  <span className="absolute right-3 top-3 inline-flex translate-y-1 items-center gap-1 rounded-full bg-background/90 px-2.5 py-1 text-[11px] font-medium text-foreground opacity-0 shadow-sm backdrop-blur transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                    Live <ArrowUpRight className="h-3 w-3" />
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="accent">{project.category}</Badge>
                  <span className="font-mono text-xs text-muted-foreground">
                    {project.year}
                  </span>
                </div>

                <h3 className="mt-3 text-lg font-semibold leading-snug text-foreground transition-colors duration-200 group-hover:text-accent">
                  {project.title}
                </h3>

                <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-muted-foreground">
                  {project.description}
                </p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {project.tech_stack.slice(0, 4).map((tech) => (
                    <Badge key={tech} variant="secondary">
                      {tech}
                    </Badge>
                  ))}
                </div>

                {(project.github_url || project.live_url) && (
                  <div className="mt-5 flex items-center gap-3 border-t border-border pt-4">
                    {project.github_url && (
                      <Link
                        href={project.github_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground transition-colors duration-150 hover:text-accent"
                      >
                        <Github className="h-3.5 w-3.5" />
                        Source
                      </Link>
                    )}
                    {project.live_url && (
                      <Link
                        href={project.live_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground transition-colors duration-150 hover:text-accent"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Live demo
                      </Link>
                    )}
                  </div>
                )}
              </div>
            </motion.article>
          ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}
