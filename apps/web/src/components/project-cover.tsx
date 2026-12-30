import Image from "next/image";
import { ViewTransition } from "react";
import type { Project } from "@/lib/projects";
import { isOptimizableImage } from "@/lib/filter-projects";
import { cn } from "@/lib/utils";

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

/** Local paths served as-is need "+" and spaces escaped, or the static server misreads them. */
function imageSrc(src: string): string {
  return src.startsWith("/") && !isOptimizableImage(src) ? encodeURI(src).replaceAll("+", "%2B") : src;
}

/**
 * A project's cover at 16:10. The shared view-transition name lets the image morph
 * from its card into the project page on navigation.
 */

export function ProjectCover({
  project,
  sizes,
  priority = false,
  className,
  imageClassName,
}: {
  project: Project;
  sizes: string;
  priority?: boolean;
  className?: string;
  imageClassName?: string;
}) {
  return (
    <ViewTransition name={`project-cover-${project.slug}`}>
      <div className={cn("relative aspect-16/10 w-full overflow-hidden bg-secondary", className)}>
        {project.image_url ? (
          <Image
            src={imageSrc(project.image_url)}
            alt={`${project.title} cover`}
            fill
            sizes={sizes}
            priority={priority}
            unoptimized={!isOptimizableImage(project.image_url)}
            className={cn("object-cover", imageClassName)}
          />
        ) : (
          <FallbackCover project={project} />
        )}
      </div>
    </ViewTransition>
  );
}
