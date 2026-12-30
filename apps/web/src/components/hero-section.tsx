"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RoleDuration } from "@/components/role-duration";
import { PROFILE } from "@/data/profile";

const currentRole = PROFILE.experience.find((role) => !role.end);

export function HeroSection() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 lg:px-8 lg:pb-24 lg:pt-20">
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="lg:col-span-7"
        >
          {currentRole && (
            <Link
              href="/about#experience"
              className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent/60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
              </span>
              Currently {currentRole.title} at {currentRole.org.split(" (")[0]}
              <span className="text-muted-foreground/70">
                · <RoleDuration start={currentRole.start} />
              </span>
            </Link>
          )}
          <p className="text-sm font-medium text-accent">{PROFILE.role}</p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            {PROFILE.headline}
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            {PROFILE.summary}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button asChild size="lg" variant="default" className="group/cta">
              <Link href="/projects">
                View projects
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover/cta:translate-x-0.5" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/contact">Contact me</Link>
            </Button>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.08 }}
          className="lg:col-span-5"
        >
          <div className="relative mx-auto aspect-4/5 max-w-sm overflow-hidden rounded-2xl border border-border bg-secondary">
            <Image
              src="/rahul.png"
              alt={PROFILE.name}
              fill
              priority
              sizes="(max-width: 1024px) 384px, 420px"
              className="object-cover"
            />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
