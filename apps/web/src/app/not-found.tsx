import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <p className="font-mono text-sm text-accent">404</p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Page not found</h1>
      <p className="mt-3 text-muted-foreground">
        That page doesn&apos;t exist, or the project isn&apos;t published yet.
      </p>
      <div className="mt-8 flex gap-3">
        <Button asChild>
          <Link href="/projects">Browse projects</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Home</Link>
        </Button>
      </div>
    </div>
  );
}
