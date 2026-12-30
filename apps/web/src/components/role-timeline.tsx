"use client";

import { motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import type { Role } from "@/data/profile";
import { Badge } from "@/components/ui/badge";
import { RoleDuration } from "@/components/role-duration";
import { formatPeriod } from "@/lib/dates";
import { cn } from "@/lib/utils";

export function RoleTimeline({ roles }: { roles: Role[] }) {
  return (
    <ol className="relative space-y-5 border-l border-border pl-6 sm:pl-8">
      {roles.map((role, index) => {
        const current = !role.end;
        return (
          <motion.li
            key={`${role.org}-${role.start}`}
            initial={{ opacity: 0, x: -12 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, delay: Math.min(index * 0.06, 0.3), ease: "easeOut" }}
            className="relative"
          >
            {/* Timeline node; the current role pulses. */}
            <span
              aria-hidden
              className={cn(
                "absolute left-[-31px] top-6 flex h-3 w-3 items-center justify-center sm:left-[-39px]",
              )}
            >
              {current && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent/60" />
              )}
              <span
                className={cn(
                  "relative inline-flex h-3 w-3 rounded-full border-2",
                  current ? "border-accent bg-accent" : "border-border bg-background",
                )}
              />
            </span>

            <motion.div
              whileHover={{ y: -3 }}
              transition={{ type: "spring", stiffness: 300, damping: 22 }}
              className="rounded-xl border border-border bg-card p-5 transition-shadow duration-200 hover:shadow-lg hover:shadow-foreground/5"
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-mono text-xs text-accent">
                  {formatPeriod(role.start, role.end)}
                </span>
                <span className="font-mono text-xs text-muted-foreground">
                  · <RoleDuration start={role.start} end={role.end} />
                </span>
                {current && <Badge variant="accent">Current</Badge>}
              </div>

              <h3 className="mt-2 text-base font-semibold text-foreground">
                {role.title}
                {role.type && (
                  <span className="ml-2 text-sm font-normal text-muted-foreground">
                    ({role.type})
                  </span>
                )}
              </h3>

              {role.href ? (
                <a
                  href={role.href}
                  target="_blank"
                  rel="noreferrer"
                  className="group/org mt-0.5 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-accent"
                >
                  {role.org}
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover/org:-translate-y-0.5 group-hover/org:translate-x-0.5" />
                </a>
              ) : (
                <p className="mt-0.5 text-sm text-muted-foreground">{role.org}</p>
              )}

              <ul className="mt-3 space-y-1.5 text-sm leading-relaxed text-muted-foreground">
                {role.highlights.map((point) => (
                  <li key={point} className="flex gap-2">
                    <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent/70" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {role.tech.map((tech) => (
                  <Badge key={tech} variant="secondary">
                    {tech}
                  </Badge>
                ))}
              </div>
            </motion.div>
          </motion.li>
        );
      })}
    </ol>
  );
}
