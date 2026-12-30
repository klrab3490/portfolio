"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, ExternalLink, Search } from "lucide-react";
import { GitHubIcon } from "@/components/icons";
import type { Project } from "@/lib/projects";
import { ALL, filterProjects, projectCategories } from "@/lib/filter-projects";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ProjectCover } from "@/components/project-cover";
import { cn } from "@/lib/utils";

interface ProjectGridProps {
  projects: Project[];
  showSearch?: boolean;
  initialCategory?: string;
  initialQuery?: string;
  /** Called when the filter changes, e.g. to mirror it in the URL. */
  onFilterChange?: (category: string, query: string) => void;
}

export function ProjectGrid({
  projects,
  showSearch = false,
  initialCategory = ALL,
  initialQuery = "",
  onFilterChange,
}: ProjectGridProps) {
  const categories = useMemo(() => projectCategories(projects), [projects]);
  const [selectedCategory, setSelectedCategory] = useState(
    categories.includes(initialCategory) ? initialCategory : ALL
  );
  const [query, setQuery] = useState(initialQuery);

  const filtered = useMemo(
    () => filterProjects(projects, selectedCategory, query),
    [projects, selectedCategory, query]
  );

  function selectCategory(category: string) {
    setSelectedCategory(category);
    onFilterChange?.(category, query);
  }

  function changeQuery(value: string) {
    setQuery(value);
    onFilterChange?.(selectedCategory, value);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter projects by category">
          {categories.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={active}
                onClick={() => selectCategory(category)}
                className={cn(
                  "relative isolate rounded-lg border px-3.5 py-1.5 text-sm font-medium transition-colors duration-150",
                  active
                    ? "border-transparent text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                {active && (
                  <motion.span
                    layoutId={`filter-active-${showSearch ? "full" : "home"}`}
                    className="absolute inset-0 -z-10 rounded-lg bg-primary"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                {category}
              </button>
            );
          })}
        </div>

        {showSearch && (
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={query}
              onChange={(e) => changeQuery(e.target.value)}
              placeholder="Search projects or tech..."
              className="pl-9"
              aria-label="Search projects"
            />
          </div>
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        {filtered.length} {filtered.length === 1 ? "project" : "projects"} shown
      </p>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
          <p className="text-sm text-muted-foreground">No projects match that filter yet.</p>
        </div>
      ) : (
        <motion.div layout className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {filtered.map((project, index) => (
              <ProjectCard key={project.id} project={project} index={index} />
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}

function ProjectCard({ project, index }: { project: Project; index: number }) {
  return (
    <motion.article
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
      className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-[border-color,box-shadow] duration-300 hover:border-accent/40 hover:shadow-xl hover:shadow-foreground/6"
    >
      <div className="relative">
        <ProjectCover
          project={project}
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          imageClassName="transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
        {project.live_url && (
          <span className="pointer-events-none absolute right-3 top-3 inline-flex translate-y-1 items-center gap-1 rounded-full bg-background/90 px-2.5 py-1 text-[11px] font-medium text-foreground opacity-0 shadow-xs backdrop-blur-sm transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            Live <ArrowUpRight className="h-3 w-3" />
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <Badge variant="accent">{project.category}</Badge>
          <span className="font-mono text-xs text-muted-foreground">{project.year}</span>
        </div>

        <h3 className="mt-3 text-lg font-semibold leading-snug text-foreground transition-colors duration-200 group-hover:text-accent">
          {/* Stretched link: the whole card opens the project page. */}
          <Link href={`/projects/${project.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring">
            {project.title}
          </Link>
        </h3>

        <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-muted-foreground">
          {project.tagline || project.description}
        </p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {project.tech_stack.slice(0, 4).map((tech) => (
            <Badge key={tech} variant="secondary">
              {tech}
            </Badge>
          ))}
          {project.tech_stack.length > 4 && (
            <Badge variant="outline">+{project.tech_stack.length - 4}</Badge>
          )}
        </div>

        {(project.github_url || project.live_url) && (
          <div className="relative z-10 mt-5 flex items-center gap-3 border-t border-border pt-4">
            {project.github_url && (
              <a
                href={project.github_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground transition-colors duration-150 hover:text-accent"
              >
                <GitHubIcon className="h-3.5 w-3.5" />
                Source
              </a>
            )}
            {project.live_url && (
              <a
                href={project.live_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground transition-colors duration-150 hover:text-accent"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Live demo
              </a>
            )}
          </div>
        )}
      </div>
    </motion.article>
  );
}

/** The projects page's grid, with the category and search kept in the URL (?category=AI&q=next). */
export function ProjectGridWithUrl({ projects }: { projects: Project[] }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  function syncUrl(category: string, query: string) {
    const params = new URLSearchParams();
    if (category !== ALL) params.set("category", category);
    if (query.trim()) params.set("q", query.trim());
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return (
    <ProjectGrid
      projects={projects}
      showSearch
      initialCategory={searchParams.get("category") ?? ALL}
      initialQuery={searchParams.get("q") ?? ""}
      onFilterChange={syncUrl}
    />
  );
}
