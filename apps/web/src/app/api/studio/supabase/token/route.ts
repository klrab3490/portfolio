import {
  STUDIO_OAUTH_REDIRECT,
  SUPABASE_API,
  isAuthCode,
  isCodeVerifier,
  studioOAuthCredentials,
} from "@/lib/studio-oauth";

/**
 * Exchanges Studio's one-time code (plus its PKCE verifier) for a Management API access token.
 * The code is useless without the verifier, which only the Studio that started the flow has.
 * The refresh token is dropped: Studio needs the token for a minute, to read the project's keys.
 */
export async function POST(request: Request) {
  const creds = studioOAuthCredentials();
  if (!creds) {
    return Response.json({ error: "Connect with Supabase is not set up on the website." }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as { code?: unknown; codeVerifier?: unknown } | null;
  if (!body || !isAuthCode(body.code) || !isCodeVerifier(body.codeVerifier)) {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const res = await fetch(`${SUPABASE_API}/v1/oauth/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code: body.code,
      redirect_uri: STUDIO_OAUTH_REDIRECT,
      code_verifier: body.codeVerifier,
    }),
    cache: "no-store",
  });

  const data = (await res.json().catch(() => ({}))) as {
    access_token?: string;
    expires_in?: number;
    error?: string;
    error_description?: string;
    message?: string;
  };
  if (!res.ok || !data.access_token) {
    const reason = data.error_description || data.message || data.error || `HTTP ${res.status}`;
    return Response.json({ error: `Supabase refused the sign-in: ${reason}` }, { status: 502 });
  }

  return Response.json(
    { accessToken: data.access_token, expiresIn: data.expires_in ?? null },
    { headers: { "Cache-Control": "no-store" } }
  );
}
