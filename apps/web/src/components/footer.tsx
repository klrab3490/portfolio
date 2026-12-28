import Link from "next/link";
import { PROFILE } from "@/data/profile";

export function Footer() {
  return (
    <footer className="border-t border-border bg-card/50">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div>
          <p className="text-sm font-semibold text-foreground">{PROFILE.name}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Portfolio v3 · Built with Next.js, ShadCN UI, Motion, and Supabase.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
          {PROFILE.socials.map((social) => (
            <Link
              key={social.label}
              href={social.href}
              target="_blank"
              rel="noreferrer"
              className="transition-colors duration-150 hover:text-foreground"
            >
              {social.label}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}
