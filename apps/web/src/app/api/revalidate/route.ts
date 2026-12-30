import { revalidateTag } from "next/cache";
import { timingSafeEqual } from "node:crypto";
import { PROJECTS_TAG } from "@/lib/supabase";

/**
 * Portfolio Studio calls this after saving or deleting a project, so the site shows the
 * change immediately instead of after the hourly refresh.
 * Requires REVALIDATE_SECRET in the site's environment, sent as `Authorization: Bearer <secret>`.
 */
export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) {
    return Response.json({ error: "Revalidation is not configured." }, { status: 503 });
  }

  const sent = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const a = Buffer.from(sent);
  const b = Buffer.from(secret);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  revalidateTag(PROJECTS_TAG, { expire: 0 });
  return Response.json({ revalidated: true, at: new Date().toISOString() });
}
