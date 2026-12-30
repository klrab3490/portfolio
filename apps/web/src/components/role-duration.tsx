"use client";

import { formatDuration } from "@/lib/dates";

/**
 * Pages are statically built, so an ongoing role's duration is worked out in the
 * browser to stay current. The server-rendered value is replaced on hydration.
 */
export function RoleDuration({ start, end }: { start: string; end?: string }) {
  return <span suppressHydrationWarning>{formatDuration(start, end)}</span>;
}
