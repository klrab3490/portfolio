import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";
import { GitHubIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProjectCover } from "@/components/project-cover";
import { FadeIn } from "@/components/fade-in";
import { fetchProjectBySlug, fetchPublishedProjects } from "@/lib/projects";

export const revalidate = 300;

export async function generateStaticParams() {
  const { projects } = await fetchPublishedProjects();
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = await fetchProjectBySlug(slug);
  if (!project) return { title: "Project not found" };
  const images = project.image_url ? [{ url: project.image_url, width: 1600, height: 1000 }] : undefined;
  return {
    title: project.title,
    description: project.tagline || project.description.slice(0, 160),
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: { title: project.title, description: project.tagline, images },
    twitter: { card: "summary_large_image", title: project.title, description: project.tagline, images },
  };
}

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  const { projects } = await fetchPublishedProjects();
  const index = projects.findIndex((p) => p.slug === slug);
  if (index === -1) notFound();

  const project = projects[index];
  const next = projects[(index + 1) % projects.length];
  const related = projects
    .filter((p) => p.slug !== project.slug && p.category === project.category)
    .slice(0, 3);

  return (
    <article className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <Link
        href="/projects"
        className="group inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
        All projects
      </Link>

      <FadeIn className="mt-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="accent">{project.category}</Badge>
          <span className="font-mono text-xs text-muted-foreground">{project.year}</span>
          {project.featured && <Badge variant="outline">Featured</Badge>}
        </div>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-5xl">{project.title}</h1>
        {project.tagline && (
          <p className="mt-3 max-w-3xl text-lg text-muted-foreground">{project.tagline}</p>
        )}
      </FadeIn>

      <div className="mt-8 overflow-hidden rounded-2xl border border-border">
        <ProjectCover project={project} sizes="(max-width: 1024px) 100vw, 1024px" priority />
      </div>

      <FadeIn delay={0.1} className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">About</h2>
          <p className="mt-3 text-base leading-relaxed text-foreground/90 sm:text-lg">{project.description}</p>
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Built with</h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {project.tech_stack.map((tech) => (
                <Badge key={tech} variant="secondary">
                  {tech}
                </Badge>
              ))}
            </div>
          </div>

          {(project.live_url || project.github_url) && (
            <div className="flex flex-wrap gap-2">
              {project.live_url && (
                <Button asChild variant="accent">
                  <a href={project.live_url} target="_blank" rel="noreferrer">
                    <ExternalLink className="h-4 w-4" />
                    Live demo
                  </a>
                </Button>
              )}
              {project.github_url && (
                <Button asChild variant="outline">
                  <a href={project.github_url} target="_blank" rel="noreferrer">
                    <GitHubIcon className="h-4 w-4" />
                    Source
                  </a>
                </Button>
              )}
            </div>
          )}
        </aside>
      </FadeIn>

      {related.length > 0 && (
        <section className="mt-16 border-t border-border pt-10">
          <h2 className="text-xl font-bold tracking-tight text-foreground">More {project.category} projects</h2>
          <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {related.map((p) => (
              <li key={p.slug}>
                <Link
                  href={`/projects/${p.slug}`}
                  className="group block overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-accent/40"
                >
                  <ProjectCover project={p} sizes="(max-width: 640px) 100vw, 320px" imageClassName="transition-transform duration-500 group-hover:scale-[1.04]" />
                  <p className="p-4 text-sm font-semibold text-foreground group-hover:text-accent">{p.title}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {next && next.slug !== project.slug && (
        <Link
          href={`/projects/${next.slug}`}
          className="group mt-12 flex items-center justify-between rounded-xl border border-border bg-card p-5 transition-colors hover:border-accent/40"
        >
          <span>
            <span className="block text-xs font-medium uppercase tracking-wider text-muted-foreground">Next project</span>
            <span className="mt-1 block text-lg font-semibold text-foreground group-hover:text-accent">{next.title}</span>
          </span>
          <ArrowRight className="h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-accent" />
        </Link>
      )}
    </article>
  );
}
