import { ProjectGrid } from "@/components/project-grid";
import { fetchPublishedProjects } from "@/lib/projects";

export const revalidate = 60;

export default async function ProjectsPage() {
  const { projects } = await fetchPublishedProjects();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="mb-10 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Projects
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          A living archive of web platforms, desktop tools, AI experiments, and hardware builds.
        </p>
      </div>

      <ProjectGrid projects={projects} showSearch />
    </div>
  );
}
