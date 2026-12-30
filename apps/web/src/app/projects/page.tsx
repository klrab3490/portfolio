import type { Metadata } from "next";
import { Suspense } from "react";
import { ProjectGrid, ProjectGridWithUrl } from "@/components/project-grid";
import { fetchPublishedProjects } from "@/lib/projects";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Projects",
  description: "Agentic AI systems, web platforms, desktop tools, and hardware builds by Rahul A B.",
};

export default async function ProjectsPage() {
  const { projects } = await fetchPublishedProjects();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="mb-10 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Projects</h1>
        <p className="mt-3 text-base text-muted-foreground">
          {projects.length > 0 ? `${projects.length} builds` : "A living archive"} across agentic AI, web
          platforms, desktop tools, and hardware, from client work to weekend experiments.
        </p>
      </div>

      {/* The URL-synced grid reads search params; the static grid renders until it hydrates. */}
      <Suspense fallback={<ProjectGrid projects={projects} showSearch />}>
        <ProjectGridWithUrl projects={projects} />
      </Suspense>
    </div>
  );
}
