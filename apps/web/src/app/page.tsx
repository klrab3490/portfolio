import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HeroSection } from "@/components/hero-section";
import { ProjectGrid } from "@/components/project-grid";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PROFILE } from "@/data/profile";
import { fetchPublishedProjects } from "@/lib/projects";

export const revalidate = 60;

export default async function HomePage() {
  const { projects } = await fetchPublishedProjects();
  const featured = projects.filter((p) => p.featured);
  const displayProjects = featured.length > 0 ? featured : projects.slice(0, 6);

  return (
    <div>
      <HeroSection />

      <section className="border-t border-border bg-card/40 py-16 lg:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Selected projects
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Web apps, desktop tools, and embedded hardware systems.
              </p>
            </div>
            <Link
              href="/projects"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
            >
              Browse all projects
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <ProjectGrid projects={displayProjects} />
        </div>
      </section>

      <section className="border-t border-border py-16 lg:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Core stack
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Tools and technologies I use across web, backend, and hardware builds.
              </p>
              <Link href="/about" className="mt-5 inline-block">
                <Button variant="outline" size="sm">
                  More about me
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-8">
              {PROFILE.skills.map((group) => (
                <div
                  key={group.group}
                  className="rounded-xl border border-border bg-card p-5"
                >
                  <h3 className="text-sm font-semibold text-foreground">
                    {group.group}
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {group.items.map((item) => (
                      <Badge key={item} variant="secondary">
                        {item}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
