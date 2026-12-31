import { STUDIO_OAUTH_REDIRECT, SUPABASE_API, studioOAuthCredentials } from "@/lib/studio-oauth";

/** Public settings Portfolio Studio needs to start "Connect with Supabase". */
export function GET() {
  const creds = studioOAuthCredentials();
  if (!creds) {
    return Response.json({ error: "Connect with Supabase is not set up on the website." }, { status: 503 });
  }
  return Response.json({
    clientId: creds.clientId,
    authorizeUrl: `${SUPABASE_API}/v1/oauth/authorize`,
    redirectUri: STUDIO_OAUTH_REDIRECT,
  });
}
