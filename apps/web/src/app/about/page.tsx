import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { RoleTimeline } from "@/components/role-timeline";
import { PROFILE } from "@/data/profile";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <section className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            About
          </h1>
          <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg">
            {PROFILE.bio}
          </p>
          <blockquote className="mt-6 border-l-2 border-accent pl-4 text-sm italic text-muted-foreground">
            {PROFILE.quote}
          </blockquote>
          <div className="mt-6">
            <Image
              src="/sign.png"
              alt="Rahul A B signature"
              width={140}
              height={56}
              className="h-auto w-36 opacity-85"
            />
          </div>
        </div>

        <div className="lg:col-span-4">
          <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-border bg-secondary">
            <Image
              src="/rahul.png"
              alt={PROFILE.name}
              fill
              sizes="(max-width: 1024px) 100vw, 320px"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      <section id="experience" className="mt-16 scroll-mt-24 border-t border-border pt-12">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Experience
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Where I work now, and the roles and client work that led here.
        </p>
        <div className="mt-8">
          <RoleTimeline roles={PROFILE.experience} />
        </div>
      </section>

      <section id="internships" className="mt-16 scroll-mt-24 border-t border-border pt-12">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Internships
        </h2>
        <div className="mt-8">
          <RoleTimeline roles={PROFILE.internships} />
        </div>
      </section>

      <section className="mt-16 border-t border-border pt-12">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Skills &amp; Technologies
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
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
      </section>

      <section className="mt-16 grid grid-cols-1 gap-10 border-t border-border pt-12 md:grid-cols-2">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Education
          </h2>
          <div className="mt-6 space-y-4">
            {PROFILE.education.map((edu) => (
              <div
                key={edu.title}
                className="rounded-xl border border-border bg-card p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-accent">
                    {edu.period}
                  </span>
                  <Badge variant="outline">{edu.board}</Badge>
                </div>
                <h3 className="mt-2 text-base font-semibold text-foreground">
                  {edu.title}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">{edu.place}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Volunteering
          </h2>
          <div className="mt-6 space-y-4">
            {PROFILE.volunteering.map((vol) => (
              <div
                key={`${vol.role}-${vol.period}`}
                className="rounded-xl border border-border bg-card p-5"
              >
                <span className="font-mono text-xs text-accent">
                  {vol.period}
                </span>
                <h3 className="mt-2 text-base font-semibold text-foreground">
                  {vol.role}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">{vol.org}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
