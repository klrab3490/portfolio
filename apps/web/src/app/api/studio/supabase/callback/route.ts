import { loopbackRedirect } from "@/lib/studio-oauth";

/** Supabase redirects here after the user approves; pass the code on to Studio on this machine. */
export function GET(request: Request) {
  const target = loopbackRedirect(new URL(request.url).searchParams);
  return new Response(null, {
    status: 302,
    headers: { Location: target, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });
}
