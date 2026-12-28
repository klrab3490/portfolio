import type { SupabaseClient } from "@supabase/supabase-js";
import { bridgeErrorMessage } from "./github";

// Bridge to electron/auth.cjs (exposed by electron/preload.cjs).
export interface AuthBridge {
  callbackUrl(): Promise<string>;
  oauth(authorizeUrl: string): Promise<{ code: string } | { error: string }>;
  cancelOAuth(): Promise<void>;
  keychainAvailable(): Promise<boolean>;
  getSavedLogin(): Promise<{ email: string; password: string } | null>;
  setSavedLogin(login: { email: string; password: string }): Promise<boolean>;
  clearSavedLogin(): Promise<void>;
}

/** Undefined outside the desktop app (e.g. the Vite page in a normal browser). */
export function getAuthBridge(): AuthBridge | undefined {
  return window.studio?.auth;
}

function friendlyOAuthError(message: string): string {
  if (/provider is not enabled|unsupported provider/i.test(message)) {
    return "GitHub sign-in isn't enabled in Supabase yet (Authentication → Sign In / Providers → GitHub).";
  }
  if (/signups? not allowed|signup is disabled/i.test(message)) {
    return "This GitHub account isn't linked to the studio admin. Sign in with email and password, then use \"Link GitHub\".";
  }
  if (/manual linking is disabled/i.test(message)) {
    return "Linking is turned off in Supabase. Turn on \"Allow manual linking\" (Authentication → Sign In / Providers), then try again.";
  }
  if (/already linked|identity.*exists/i.test(message)) {
    return "This GitHub account is already linked to another user in Supabase.";
  }
  if (/redirect/i.test(message)) {
    return `${message}. Add the studio's callback URL to Supabase → Authentication → URL Configuration → Redirect URLs.`;
  }
  return message;
}

async function runOAuth(client: SupabaseClient, authorizeUrl: string | undefined): Promise<void> {
  const bridge = getAuthBridge();
  if (!bridge) throw new Error("GitHub sign-in works in the desktop app only.");
  if (!authorizeUrl) throw new Error("Supabase didn't return a sign-in URL.");

  let result: Awaited<ReturnType<AuthBridge["oauth"]>>;
  try {
    result = await bridge.oauth(authorizeUrl);
  } catch (err) {
    throw new Error(bridgeErrorMessage(err));
  }
  if ("error" in result) throw new Error(friendlyOAuthError(result.error));

  const { data, error } = await client.auth.exchangeCodeForSession(result.code);
  if (error) throw new Error(friendlyOAuthError(error.message));

  // GitHub's access token comes with this sign-in only. Hand it to the main process (encrypted
  // storage) so "Import from GitHub" can use the linked account. Not fatal if it fails.
  const providerToken = data.session?.provider_token;
  const github = window.studio?.github;
  if (providerToken && github) {
    try {
      await github.setToken(providerToken);
    } catch {
      // the import will offer to connect again
    }
  }
}

// read:user + user:email identify you for the commit check; repo lists and reads private repos too.
const GITHUB_SCOPES = "repo read:user user:email";

/** Signs in with GitHub through Supabase. The admin check then runs as for any sign-in. */
export async function signInWithGitHub(client: SupabaseClient): Promise<void> {
  const bridge = getAuthBridge();
  if (!bridge) throw new Error("GitHub sign-in works in the desktop app only.");
  const { data, error } = await client.auth.signInWithOAuth({
    provider: "github",
    options: {
      redirectTo: await bridge.callbackUrl(),
      skipBrowserRedirect: true,
      scopes: GITHUB_SCOPES,
    },
  });
  if (error) throw new Error(friendlyOAuthError(error.message));
  await runOAuth(client, data.url);
}

/** Links a GitHub account to the signed-in user, so "Sign in with GitHub" reaches the same account. */
export async function linkGitHub(client: SupabaseClient): Promise<void> {
  const bridge = getAuthBridge();
  if (!bridge) throw new Error("Linking GitHub works in the desktop app only.");
  const { data, error } = await client.auth.linkIdentity({
    provider: "github",
    options: {
      redirectTo: await bridge.callbackUrl(),
      skipBrowserRedirect: true,
      scopes: GITHUB_SCOPES,
    },
  });
  if (error) throw new Error(friendlyOAuthError(error.message));
  await runOAuth(client, data.url);
}
