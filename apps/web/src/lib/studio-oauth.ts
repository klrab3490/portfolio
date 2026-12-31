import { SITE_URL } from "./site";

/**
 * "Connect with Supabase" in Portfolio Studio.
 *
 * Studio opens Supabase's OAuth page in the browser. Supabase redirects here (the URL registered
 * on the OAuth app), we forward the one-time code to Studio's loopback server, and Studio sends
 * it back to /token, where the client secret turns it into a short-lived Management API token.
 * The secret never ships in the desktop app.
 */
export const SUPABASE_API = "https://api.supabase.com";

/** Register exactly this as the OAuth app's redirect URL in Supabase. */
export const STUDIO_OAUTH_REDIRECT = `${SITE_URL}/api/studio/supabase/callback`;

/** Studio's loopback server (apps/desktop/electron/auth.cjs). Fixed, so this is not an open redirect. */
export const STUDIO_LOOPBACK = "http://127.0.0.1:47823/supabase/callback";

export function studioOAuthCredentials(): { clientId: string; clientSecret: string } | null {
  const clientId = process.env.SUPABASE_OAUTH_CLIENT_ID?.trim();
  const clientSecret = process.env.SUPABASE_OAUTH_CLIENT_SECRET?.trim();
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

const SAFE_PARAM = /^[\w.~+/=-]{1,2048}$/;

/** Builds the loopback URL from Supabase's redirect, keeping only the expected parameters. */
export function loopbackRedirect(params: URLSearchParams): string {
  const out = new URL(STUDIO_LOOPBACK);
  for (const name of ["code", "state"]) {
    const value = params.get(name);
    if (value && SAFE_PARAM.test(value)) out.searchParams.set(name, value);
  }
  const error = params.get("error_description") || params.get("error");
  if (error) out.searchParams.set("error", error.slice(0, 300));
  if (!out.searchParams.has("code") && !out.searchParams.has("error")) {
    out.searchParams.set("error", "Supabase didn't return an authorization code.");
  }
  return out.toString();
}

/** PKCE verifiers are 43-128 unreserved characters (RFC 7636). */
export function isCodeVerifier(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9._~-]{43,128}$/.test(value);
}

export function isAuthCode(value: unknown): value is string {
  return typeof value === "string" && SAFE_PARAM.test(value);
}
