const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parseMonth(value: string): { year: number; month: number } {
  const [year, month] = value.split("-").map(Number);
  return { year, month };
}

/** "2025-08" -> "Aug 2025" */
export function formatMonth(value: string): string {
  const { year, month } = parseMonth(value);
  return `${MONTHS[month - 1]} ${year}`;
}

export function formatPeriod(start: string, end?: string): string {
  return `${formatMonth(start)} – ${end ? formatMonth(end) : "Present"}`;
}

/**
 * Length of a role, counting both the first and last month (the way LinkedIn does):
 * Aug 2025 – Dec 2026 is "1 yr 5 mos". An ongoing role runs to the current month.
 */
export function formatDuration(start: string, end?: string, now: Date = new Date()): string {
  const from = parseMonth(start);
  const to = end ? parseMonth(end) : { year: now.getFullYear(), month: now.getMonth() + 1 };
  const total = Math.max(1, (to.year - from.year) * 12 + (to.month - from.month) + 1);
  const years = Math.floor(total / 12);
  const months = total % 12;
  const parts: string[] = [];
  if (years) parts.push(`${years} yr${years > 1 ? "s" : ""}`);
  if (months) parts.push(`${months} mo${months > 1 ? "s" : ""}`);
  return parts.join(" ");
}
