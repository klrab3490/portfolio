import type { StudioClient } from "../lib/supabase";
import { useState } from "react";
import { Github, Loader2, Settings } from "lucide-react";
import { getAuthBridge, signInWithGitHub } from "../lib/auth";
import { getLastEmail, saveLastEmail } from "../lib/lastEmail";
import logoUrl from "../assets/logo.svg";

interface Props {
  client: StudioClient;
  /** False: first-time setup, show "Create admin account" instead of the sign-in form. */
  adminExists: boolean;
  setAdminExists: (exists: boolean) => void;
  setupError: string;
  /** Shared with the admin check, which reports a denied account here. */
  authError: string;
  setAuthError: (message: string) => void;
  onOpenSettings: () => void;
}

export default function SignInScreen({
  client,
  adminExists,
  setAdminExists,
  setupError,
  authError,
  setAuthError,
  onOpenSettings,
}: Props) {
  const [email, setEmail] = useState(getLastEmail);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [signingIn, setSigningIn] = useState(false);
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [githubSigningIn, setGithubSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState("");

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    setSigningIn(true);
    const { error } = await client.auth.signInWithPassword({ email, password });
    setSigningIn(false);
    if (error) {
      setAuthError(error.message);
      return;
    }
    // Only the email is remembered, to prefill this form. Supabase keeps the session itself.
    saveLastEmail(email);
    setPassword("");
  }

  async function handleCreateAdmin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    setAuthNotice("");
    if (password.length < 8) {
      setAuthError("Use a password of at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setAuthError("The passwords don't match.");
      return;
    }
    setCreatingAdmin(true);
    const { data, error } = await client.auth.signUp({ email, password });
    setCreatingAdmin(false);
    if (error) {
      setAuthError(
        /signups? not allowed|signup is disabled/i.test(error.message)
          ? "Sign-ups are turned off in Supabase. Turn on \"Allow new users to sign up\" (Authentication → Sign In / Providers) to create the admin, then turn it off again."
          : error.message
      );
      return;
    }
    saveLastEmail(email);
    setPassword("");
    setConfirmPassword("");
    if (!data.session) {
      // Email confirmation is on: the account exists but must be confirmed before signing in.
      setAdminExists(true);
      setAuthNotice(
        `Account created. Open the confirmation link sent to ${email}, then sign in here to finish setup.`
      );
    }
    // With a session, the admin check (useAdmin) makes this account the admin.
  }

  async function handleGitHubSignIn() {
    setAuthError("");
    setAuthNotice("");
    setGithubSigningIn(true);
    try {
      await signInWithGitHub(client);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : String(err));
    } finally {
      setGithubSigningIn(false);
    }
  }

  if (!adminExists) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-100 p-6 dark:bg-stone-950">
        <form
          onSubmit={handleCreateAdmin}
          className="w-full max-w-md space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900"
        >
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold text-stone-900 dark:text-stone-100">Create admin account</h1>
            <button
              type="button"
              onClick={onOpenSettings}
              className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 dark:text-stone-400"
              title="Supabase settings"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            First-time setup: create the account you&apos;ll use to manage your portfolio. It becomes
            the studio&apos;s only admin.
          </p>
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              autoFocus
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm dark:border-stone-700"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300">Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm dark:border-stone-700"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300">Confirm password</label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm dark:border-stone-700"
            />
          </div>
          {authError && (
            <p role="alert" className="text-xs text-red-600 dark:text-red-400">
              {authError}
            </p>
          )}
          <button
            type="submit"
            disabled={creatingAdmin}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-60 dark:hover:bg-stone-200 dark:bg-stone-100 dark:text-stone-900"
          >
            {creatingAdmin && <Loader2 className="h-4 w-4 animate-spin" />}
            {creatingAdmin ? "Creating account…" : "Create admin account"}
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthError("");
              setAdminExists(true);
            }}
            className="w-full text-center text-xs text-stone-500 hover:underline dark:text-stone-400"
          >
            Already created the account? Sign in
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-100 p-6 dark:bg-stone-950">
      <form
        onSubmit={handleSignIn}
        className="w-full max-w-md space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src={logoUrl} alt="Portfolio Studio" className="h-8 w-8" />
            <h1 className="text-xl font-bold text-stone-900 dark:text-stone-100">
              Portfolio Studio
            </h1>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 dark:text-stone-400"
            title="Supabase settings"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
        <p className="text-sm text-stone-600 dark:text-stone-400">
          Sign in with your Supabase Auth admin account to manage projects and upload assets.
        </p>
        <div>
          <label className="mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300">
            Email
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            autoFocus={!email}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm dark:border-stone-700"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300">
            Password
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            autoFocus={Boolean(email)}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm dark:border-stone-700"
          />
        </div>
        {setupError && (
          <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900 dark:text-amber-200 dark:bg-amber-950/40">
            {setupError}
          </p>
        )}
        {authNotice && (
          <p role="status" className="text-xs text-emerald-700 dark:text-emerald-400">
            {authNotice}
          </p>
        )}
        {authError && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400">
            {authError}
          </p>
        )}
        <p className="text-xs text-stone-500 dark:text-stone-400">
          You stay signed in on this computer until you sign out.
        </p>
        <button
          type="submit"
          disabled={signingIn}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-60 dark:hover:bg-stone-200 dark:bg-stone-100 dark:text-stone-900"
        >
          {signingIn && <Loader2 className="h-4 w-4 animate-spin" />}
          {signingIn ? "Signing in…" : "Sign in"}
        </button>
        {getAuthBridge() && (
          <>
            <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider text-stone-400 dark:text-stone-500">
              <span className="h-px flex-1 bg-stone-200 dark:bg-stone-700" />
              or
              <span className="h-px flex-1 bg-stone-200 dark:bg-stone-700" />
            </div>
            {githubSigningIn ? (
              <div className="flex items-center justify-between rounded-lg border border-stone-200 px-3 py-2 text-xs text-stone-600 dark:border-stone-800 dark:text-stone-400">
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Finish signing in with GitHub in your browser…
                </span>
                <button
                  type="button"
                  onClick={() => getAuthBridge()?.cancelOAuth()}
                  className="font-medium text-stone-700 hover:underline dark:text-stone-300"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleGitHubSignIn}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800/60 dark:border-stone-700 dark:text-stone-200 dark:bg-stone-900"
              >
                <Github className="h-4 w-4" />
                Sign in with GitHub
              </button>
            )}
          </>
        )}
      </form>
    </div>
  );
}
