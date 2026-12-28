import { useEffect, useMemo, useState } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import {
  CheckCircle2,
  Loader2,
  ExternalLink,
  FolderPlus,
  Github,
  ImagePlus,
  LogOut,
  Pencil,
  Save,
  Settings,
  Star,
  Trash2,
  UploadCloud,
} from "lucide-react";
import {
  createDesktopSupabaseClient,
  getSavedSupabaseConfig,
  saveSupabaseConfig,
  verifySupabaseConnection,
} from "./lib/supabase";
import { slugify, type ProjectRow } from "./lib/projects";
import GitHubImport from "./components/GitHubImport";
import { getAuthBridge, linkGitHub, signInWithGitHub } from "./lib/auth";
import logoUrl from "./assets/logo.svg";


const EMPTY_FORM = {
  id: "",
  title: "",
  slug: "",
  tagline: "",
  description: "",
  category: "Web",
  techStackInput: "",
  image_url: "",
  image_path: "",
  github_url: "",
  live_url: "",
  featured: false,
  sort_order: 0,
  is_published: true,
  year: String(new Date().getFullYear()),
};


export default function App() {
  const initialConfig = useMemo(() => getSavedSupabaseConfig(), []);
  const [supabaseUrl, setSupabaseUrl] = useState(initialConfig.url);
  const [supabaseKey, setSupabaseKey] = useState(initialConfig.key);
  const [client, setClient] = useState<SupabaseClient | null>(() =>
    createDesktopSupabaseClient(initialConfig.url, initialConfig.key)
  );
  const [showConfig, setShowConfig] = useState(!initialConfig.url || !initialConfig.key);

  const [connecting, setConnecting] = useState(false);

  const [session, setSession] = useState<Session | null>(null);
  // False until the saved session (if any) has been read, so the sign-in screen doesn't flash on launch.
  const [authReady, setAuthReady] = useState(false);
  const [adminStatus, setAdminStatus] = useState<"checking" | "admin" | "denied">("checking");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [signingIn, setSigningIn] = useState(false);
  // null = not known yet. false = first-time setup: the studio asks the user to create the admin account.
  const [adminExists, setAdminExists] = useState<boolean | null>(null);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [authNotice, setAuthNotice] = useState("");
  // Kept separate from authError so a failed sign-in doesn't hide it.
  const [setupError, setSetupError] = useState("");

  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [showGitHub, setShowGitHub] = useState(false);
  // "Remember on this computer": email + password kept encrypted in the OS keychain (electron/auth.cjs).
  const [rememberLogin, setRememberLogin] = useState(false);
  const [keychainAvailable, setKeychainAvailable] = useState(false);
  const [githubSigningIn, setGithubSigningIn] = useState(false);
  const [linkingGitHub, setLinkingGitHub] = useState(false);

  useEffect(() => {
    if (!client) return;
    setAuthReady(false);
    client.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });
    const { data: listener } = client.auth.onAuthStateChange((_event, next) => {
      setSession(next);
    });
    return () => listener.subscription.unsubscribe();
  }, [client]);

  // Prefill the sign-in form from the keychain.
  useEffect(() => {
    const bridge = getAuthBridge();
    if (!bridge || session) return;
    let cancelled = false;
    bridge.keychainAvailable().then((available) => {
      if (cancelled) return;
      setKeychainAvailable(available);
      if (!available) return;
      bridge.getSavedLogin().then((saved) => {
        if (cancelled || !saved) return;
        setEmail(saved.email);
        setPassword(saved.password);
        setRememberLogin(true);
      });
    });
    return () => {
      cancelled = true;
    };
  }, [session]);

  // Find out whether the admin account has been created yet (first-time setup).
  useEffect(() => {
    if (!client) return;
    let cancelled = false;
    setAdminExists(null);
    setSetupError("");
    client.rpc("admin_exists").then(({ data, error }) => {
      if (cancelled) return;
      if (error) {
        // Can't tell: fall back to the sign-in screen and say why.
        setAdminExists(true);
        setSetupError(
          "The studio's setup functions are missing from your Supabase project, so it can't offer to create the admin account. Run the latest supabase/schema.sql in the Supabase SQL Editor, then reopen the studio."
        );
        return;
      }
      setAdminExists(data === true);
    });
    return () => {
      cancelled = true;
    };
  }, [client]);

  // Only the single admin may use the studio. If no admin exists yet, the signed-in account claims
  // the role (first-time setup). Anyone else is signed out again.
  const userId = session?.user.id;
  const signInProvider = session?.user.app_metadata?.provider;
  useEffect(() => {
    if (!client || !userId) return;
    let cancelled = false;
    setAdminStatus("checking");
    client.rpc("claim_admin").then(async ({ data, error }) => {
      if (cancelled) return;
      if (error || data !== true) {
        setAdminStatus("denied");
        setAuthError(
          error
            ? `Couldn't verify admin access: ${error.message}. Make sure supabase/schema.sql has been run.`
            : signInProvider === "github"
              ? "This GitHub account isn't linked to the studio admin. Sign in with email and password, then use \"Link GitHub\"."
              : "This account isn't the studio admin. Only the user in public.admins can sign in."
        );
        await client.auth.signOut();
        return;
      }
      setAdminExists((existed) => {
        if (existed === false) {
          setNotice(
            "Admin account created. Now turn off \"Allow new users to sign up\" in Supabase (Authentication → Sign In / Providers)."
          );
        }
        return true;
      });
      setAuthNotice("");
      setAdminStatus("admin");
    });
    return () => {
      cancelled = true;
    };
  }, [client, userId]);

  useEffect(() => {
    if (client && session && adminStatus === "admin") {
      loadProjects();
    }
  }, [client, session, adminStatus]);

  async function loadProjects() {
    if (!client) return;
    setLoadingProjects(true);
    setErrorMsg("");
    const { data, error } = await client
      .from("projects")
      .select("*")
      .order("featured", { ascending: false })
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    setLoadingProjects(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setProjects((data as ProjectRow[]) || []);
  }

  async function handleSaveConfig(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    const nextClient = createDesktopSupabaseClient(supabaseUrl, supabaseKey);
    if (!nextClient) {
      setErrorMsg("Enter a valid http(s) Supabase URL and key.");
      return;
    }
    setConnecting(true);
    const result = await verifySupabaseConnection(supabaseUrl, supabaseKey);
    setConnecting(false);
    if (!result.ok) {
      setErrorMsg(result.error);
      return;
    }
    // Save only once the connection is verified, so a bad URL or key can't break the next launch.
    saveSupabaseConfig(supabaseUrl, supabaseKey);
    setClient(nextClient);
    setSession(null);
    setAuthError("");
    setShowConfig(false);
    setNotice("Supabase connection saved.");
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    if (!client) return;
    setAuthError("");
    setSigningIn(true);
    const { error } = await client.auth.signInWithPassword({ email, password });
    setSigningIn(false);
    if (error) {
      setAuthError(error.message);
      return;
    }
    const bridge = getAuthBridge();
    if (bridge && keychainAvailable) {
      try {
        if (rememberLogin) await bridge.setSavedLogin({ email, password });
        else await bridge.clearSavedLogin();
      } catch {
        // Not fatal: the user is signed in either way.
      }
    }
    setPassword("");
  }

  async function handleCreateAdmin(e: React.FormEvent) {
    e.preventDefault();
    if (!client) return;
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
    setPassword("");
    setConfirmPassword("");
    if (!data.session) {
      // Email confirmation is on: the account exists but must be confirmed before signing in.
      setAdminExists(true);
      setAuthNotice(
        `Account created. Open the confirmation link sent to ${email}, then sign in here to finish setup.`
      );
    }
    // With a session, the claim_admin effect makes this account the admin.
  }

  async function handleGitHubSignIn() {
    if (!client) return;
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

  async function handleLinkGitHub() {
    if (!client) return;
    setErrorMsg("");
    setLinkingGitHub(true);
    try {
      await linkGitHub(client);
      setNotice("GitHub linked. You can now use \"Sign in with GitHub\".");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setLinkingGitHub(false);
    }
  }

  async function handleSignOut() {
    if (!client) return;
    await client.auth.signOut();
    setProjects([]);
    setAuthError("");
    setErrorMsg("");
    startNewProject();
  }

  function startNewProject() {
    setForm({
      ...EMPTY_FORM,
      sort_order: projects.length + 1,
    });
    setSlugTouched(false);
    setNotice("");
    setErrorMsg("");
  }

  function editProject(p: ProjectRow) {
    setForm({
      id: p.id,
      title: p.title,
      slug: p.slug,
      tagline: p.tagline || "",
      description: p.description || "",
      category: p.category || "Web",
      techStackInput: (p.tech_stack || []).join(", "),
      image_url: p.image_url || "",
      image_path: p.image_path || "",
      github_url: p.github_url || "",
      live_url: p.live_url || "",
      featured: p.featured,
      sort_order: p.sort_order,
      is_published: p.is_published,
      year: p.year || String(new Date().getFullYear()),
    });
    setSlugTouched(true);
    setNotice("");
    setErrorMsg("");
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !client) return;

    const ext = file.name.split(".").pop()?.toLowerCase() || "png";
    const base = slugify(form.slug || form.title || "project");
    const path = `projects/${base}-${Date.now()}.${ext}`;

    setUploading(true);
    setErrorMsg("");
    const { error: uploadError } = await client.storage
      .from("project-assets")
      .upload(path, file, { upsert: true, contentType: file.type });

    if (uploadError) {
      setUploading(false);
      setErrorMsg(`Image upload failed: ${uploadError.message}`);
      return;
    }

    const { data: pub } = client.storage.from("project-assets").getPublicUrl(path);
    setForm((prev) => ({
      ...prev,
      image_url: pub.publicUrl,
      image_path: path,
    }));
    setUploading(false);
    setNotice("Image uploaded to Supabase Storage.");
  }

  async function handleSaveProject(e: React.FormEvent) {
    e.preventDefault();
    if (!client) return;

    setSaving(true);
    setErrorMsg("");
    setNotice("");

    const payload = {
      title: form.title.trim(),
      slug: (form.slug || slugify(form.title)).trim(),
      tagline: form.tagline.trim(),
      description: form.description.trim(),
      category: form.category.trim() || "Web",
      tech_stack: form.techStackInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      image_url: form.image_url.trim() || null,
      image_path: form.image_path.trim() || null,
      github_url: form.github_url.trim() || null,
      live_url: form.live_url.trim() || null,
      featured: form.featured,
      sort_order: Number(form.sort_order) || 0,
      is_published: form.is_published,
      year: form.year.trim() || String(new Date().getFullYear()),
    };

    const result = form.id
      ? await client.from("projects").update(payload).eq("id", form.id)
      : await client.from("projects").insert(payload);

    setSaving(false);
    if (result.error) {
      setErrorMsg(result.error.message);
      return;
    }

    setNotice(form.id ? "Project updated." : "Project created.");
    await loadProjects();
    if (!form.id) startNewProject();
  }

  async function handleDeleteProject(p: ProjectRow) {
    if (!client) return;
    const confirmed = window.confirm(`Delete "${p.title}"?`);
    if (!confirmed) return;

    setErrorMsg("");
    const { error } = await client.from("projects").delete().eq("id", p.id);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    // Remove the image only once the row is gone, so a failed delete never leaves a broken cover.
    let storageWarning = "";
    if (p.image_path) {
      const { error: storageError } = await client.storage
        .from("project-assets")
        .remove([p.image_path]);
      if (storageError) {
        storageWarning = ` Its image could not be removed from storage: ${storageError.message}`;
      }
    }
    setNotice(`Deleted "${p.title}".${storageWarning}`);
    if (form.id === p.id) startNewProject();
    await loadProjects();
  }

  if (showConfig || !client) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-100 p-6">
        <form
          onSubmit={handleSaveConfig}
          className="w-full max-w-md space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
        >
          <h1 className="text-xl font-bold text-stone-900">
            Connect Supabase Project
          </h1>
          <p className="text-sm text-stone-600">
            Enter the Project URL and Publishable/Anon Key from your portfolio&apos;s Supabase account.
          </p>
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-700">
              Supabase URL
            </label>
            <input
              type="url"
              required
              value={supabaseUrl}
              onChange={(e) => setSupabaseUrl(e.target.value)}
              placeholder="https://xxxxx.supabase.co"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-700">
              Publishable / Anon Key
            </label>
            <input
              type="password"
              required
              value={supabaseKey}
              onChange={(e) => setSupabaseKey(e.target.value)}
              placeholder="sb_publishable_... or eyJ..."
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          {errorMsg && (
            <p role="alert" className="text-sm text-red-600">
              {errorMsg}
            </p>
          )}
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800"
            >
              {connecting ? "Checking connection…" : "Save connection"}
            </button>
            {client && (
              <button
                type="button"
                onClick={() => setShowConfig(false)}
                className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
    );
  }

  if (!authReady || (session && adminStatus === "checking") || (!session && adminExists === null)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-100">
        <div className="flex items-center gap-2 text-sm text-stone-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          {session ? "Checking admin access…" : "Loading…"}
        </div>
      </div>
    );
  }

  if (!session && adminExists === false) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-100 p-6">
        <form
          onSubmit={handleCreateAdmin}
          className="w-full max-w-md space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold text-stone-900">Create admin account</h1>
            <button
              type="button"
              onClick={() => setShowConfig(true)}
              className="rounded-lg p-2 text-stone-500 hover:bg-stone-100"
              title="Supabase settings"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
          <p className="text-sm text-stone-600">
            First-time setup: create the account you&apos;ll use to manage your portfolio. It becomes
            the studio&apos;s only admin.
          </p>
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-700">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              autoFocus
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-700">Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-700">Confirm password</label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          {authError && (
            <p role="alert" className="text-xs text-red-600">
              {authError}
            </p>
          )}
          <button
            type="submit"
            disabled={creatingAdmin}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-60"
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
            className="w-full text-center text-xs text-stone-500 hover:underline"
          >
            Already created the account? Sign in
          </button>
        </form>
      </div>
    );
  }

  if (!session || adminStatus !== "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-100 p-6">
        <form
          onSubmit={handleSignIn}
          className="w-full max-w-md space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <img src={logoUrl} alt="Portfolio Studio" className="h-8 w-8" />
              <h1 className="text-xl font-bold text-stone-900">
                Portfolio Studio
              </h1>
            </div>
            <button
              type="button"
              onClick={() => setShowConfig(true)}
              className="rounded-lg p-2 text-stone-500 hover:bg-stone-100"
              title="Supabase settings"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
          <p className="text-sm text-stone-600">
            Sign in with your Supabase Auth admin account to manage projects and upload assets.
          </p>
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-700">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              autoFocus
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-700">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          {setupError && (
            <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              {setupError}
            </p>
          )}
          {authNotice && (
            <p role="status" className="text-xs text-emerald-700">
              {authNotice}
            </p>
          )}
          {authError && (
            <p role="alert" className="text-xs text-red-600">
              {authError}
            </p>
          )}
          {keychainAvailable && (
            <label className="flex items-center gap-2 text-xs text-stone-600">
              <input
                type="checkbox"
                checked={rememberLogin}
                onChange={(e) => setRememberLogin(e.target.checked)}
              />
              Remember on this computer (saved encrypted in the system keychain)
            </label>
          )}
          <button
            type="submit"
            disabled={signingIn}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-60"
          >
            {signingIn && <Loader2 className="h-4 w-4 animate-spin" />}
            {signingIn ? "Signing in…" : "Sign in"}
          </button>
          {getAuthBridge() && (
            <>
              <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider text-stone-400">
                <span className="h-px flex-1 bg-stone-200" />
                or
                <span className="h-px flex-1 bg-stone-200" />
              </div>
              {githubSigningIn ? (
                <div className="flex items-center justify-between rounded-lg border border-stone-200 px-3 py-2 text-xs text-stone-600">
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Finish signing in with GitHub in your browser…
                  </span>
                  <button
                    type="button"
                    onClick={() => getAuthBridge()?.cancelOAuth()}
                    className="font-medium text-stone-700 hover:underline"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleGitHubSignIn}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-800 hover:bg-stone-50"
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

  return (
    <div className="flex h-screen flex-col bg-stone-50">
      <header className="flex items-center justify-between border-b border-stone-200 bg-white px-6 py-3">
        <div className="flex items-center gap-3">
          <img src={logoUrl} alt="Portfolio Studio" className="h-8 w-8" />
          <div>
            <h1 className="text-base font-bold text-stone-900">
              Portfolio Studio
            </h1>
            <p className="text-xs text-stone-500">{session.user.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={startNewProject}
            className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-orange-700"
          >
            <FolderPlus className="h-3.5 w-3.5" />
            New project
          </button>
          <button
            type="button"
            onClick={() => setShowGitHub(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
          >
            <Github className="h-3.5 w-3.5" />
            Import from GitHub
          </button>
          <button
            type="button"
            onClick={() => setShowConfig(true)}
            className="rounded-lg border border-stone-200 p-2 text-stone-600 hover:bg-stone-100"
            title="Supabase settings"
          >
            <Settings className="h-4 w-4" />
          </button>
          {getAuthBridge() &&
            !session.user.identities?.some((identity) => identity.provider === "github") && (
              <button
                type="button"
                onClick={handleLinkGitHub}
                disabled={linkingGitHub}
                title="Link your GitHub account so you can use Sign in with GitHub"
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-60"
              >
                {linkingGitHub ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Github className="h-3.5 w-3.5" />}
                {linkingGitHub ? "Linking…" : "Link GitHub"}
              </button>
            )}
          <button
            type="button"
            onClick={handleSignOut}
            className="rounded-lg border border-stone-200 p-2 text-stone-600 hover:bg-stone-100"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      <div className="grid flex-1 grid-cols-12 overflow-hidden">
        <aside className="col-span-4 overflow-y-auto border-r border-stone-200 bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Projects ({projects.length})
            </h2>
            <button
              type="button"
              onClick={loadProjects}
              className="text-xs font-medium text-orange-600 hover:underline"
            >
              Refresh
            </button>
          </div>

          {loadingProjects ? (
            <p className="py-8 text-center text-xs text-stone-500">
              Loading projects...
            </p>
          ) : projects.length === 0 ? (
            <p className="py-8 text-center text-xs text-stone-500">
              No projects yet. Create your first one on the right.
            </p>
          ) : (
            <div className="space-y-2">
              {projects.map((p) => (
                <div
                  key={p.id}
                  className={`rounded-xl border p-3 transition-colors ${
                    form.id === p.id
                      ? "border-orange-500 bg-orange-50/40"
                      : "border-stone-200 hover:bg-stone-50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => editProject(p)}
                      className="flex-1 text-left"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-semibold text-stone-900">
                          {p.title}
                        </span>
                        {p.featured && (
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-stone-500">
                        {p.category} · {p.year} ·{" "}
                        {p.is_published ? "Published" : "Draft"}
                      </p>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => editProject(p)}
                        className="rounded p-1 text-stone-500 hover:bg-stone-200/60"
                        title="Edit"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProject(p)}
                        className="rounded p-1 text-stone-500 hover:bg-red-100 hover:text-red-600"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>

        <main className="col-span-8 overflow-y-auto p-6">
          <form
            onSubmit={handleSaveProject}
            className="mx-auto max-w-2xl space-y-5 rounded-2xl border border-stone-200 bg-white p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-stone-900">
                {form.id ? "Edit project" : "Add new project"}
              </h2>
              {notice && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {notice}
                </span>
              )}
            </div>

            {errorMsg && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-stone-700">
                  Title
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      title: val,
                      slug: slugTouched ? prev.slug : slugify(val),
                    }));
                  }}
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-stone-700">
                  Slug
                </label>
                <input
                  required
                  value={form.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setForm((prev) => ({ ...prev, slug: e.target.value }));
                  }}
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-stone-700">
                Tagline
              </label>
              <input
                value={form.tagline}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, tagline: e.target.value }))
                }
                placeholder="One-line summary"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-stone-700">
                Description
              </label>
              <textarea
                required
                rows={4}
                value={form.description}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, description: e.target.value }))
                }
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-stone-700">
                  Category
                </label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, category: e.target.value }))
                  }
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="Web">Web</option>
                  <option value="Mobile">Mobile</option>
                  <option value="Hardware">Hardware</option>
                  <option value="AI">AI</option>
                  <option value="Desktop">Desktop</option>
                  <option value="Tooling">Tooling</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-stone-700">
                  Year
                </label>
                <input
                  value={form.year}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, year: e.target.value }))
                  }
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-stone-700">
                  Sort order
                </label>
                <input
                  type="number"
                  value={form.sort_order}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      sort_order: Number(e.target.value),
                    }))
                  }
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-stone-700">
                Tech stack (comma-separated)
              </label>
              <input
                value={form.techStackInput}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, techStackInput: e.target.value }))
                }
                placeholder="Next.js, Supabase, Tailwind CSS"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-stone-700">
                  GitHub URL
                </label>
                <input
                  type="url"
                  value={form.github_url}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, github_url: e.target.value }))
                  }
                  placeholder="https://github.com/klrab3490/..."
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-stone-700">
                  Live URL
                </label>
                <input
                  type="url"
                  value={form.live_url}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, live_url: e.target.value }))
                  }
                  placeholder="https://..."
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-medium text-stone-700">
                  <ImagePlus className="h-4 w-4" />
                  Cover image (Supabase Storage)
                </div>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-100">
                  <UploadCloud className="h-3.5 w-3.5" />
                  {uploading ? "Uploading..." : "Upload image"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                    disabled={uploading}
                  />
                </label>
              </div>

              <input
                value={form.image_url}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, image_url: e.target.value }))
                }
                placeholder="Or paste an image URL"
                className="mt-3 w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs"
              />

              {form.image_url && (
                <div className="mt-3 flex items-center gap-3">
                  <img
                    src={form.image_url}
                    alt="Preview"
                    className="h-20 w-32 rounded-lg border border-stone-200 object-cover"
                  />
                  <a
                    href={form.image_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-orange-600 hover:underline"
                  >
                    Open image <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}
            </div>

            <div className="flex items-center gap-6">
              <label className="inline-flex items-center gap-2 text-sm text-stone-700">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, featured: e.target.checked }))
                  }
                />
                Featured on home page
              </label>

              <label className="inline-flex items-center gap-2 text-sm text-stone-700">
                <input
                  type="checkbox"
                  checked={form.is_published}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      is_published: e.target.checked,
                    }))
                  }
                />
                Published
              </label>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {saving
                  ? "Saving..."
                  : form.id
                    ? "Save changes"
                    : "Create project"}
              </button>
            </div>
          </form>
        </main>
      </div>
      {showGitHub && client && (
        <GitHubImport
          client={client}
          githubLinked={Boolean(session?.user.identities?.some((identity) => identity.provider === "github"))}
          projects={projects}
          onClose={() => setShowGitHub(false)}
          onImported={async (project, message) => {
            await loadProjects();
            editProject(project);
            setNotice(message);
          }}
        />
      )}
    </div>
  );
}
