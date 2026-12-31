import type { StudioClient } from "../lib/supabase";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  GitFork,
  Github,
  Loader2,
  Lock,
  LogOut,
  Search,
  X,
} from "lucide-react";
import type { ProjectRow } from "../lib/projects";
import {
  bridgeErrorMessage,
  buildProjectFromRepo,
  fetchIdentity,
  fetchLanguages,
  fetchRepo,
  fetchRepos,
  findExistingProject,
  getGitHubBridge,
  getSavedClientId,
  parseRepoInput,
  saveClientId,
  verifyAuthorship,
  type GitHubIdentity,
  type GitHubRepo,
} from "../lib/github";
import { signInWithGitHub } from "../lib/auth";

interface Props {
  client: StudioClient;
  /** The studio account has a linked GitHub identity: connect through it, no OAuth App setup. */
  githubLinked: boolean;
  projects: ProjectRow[];
  onClose: () => void;
  onImported: (project: ProjectRow, message: string) => void;
}

type RepoState =
  | { kind: "checking" }
  | { kind: "rejected"; message: string }
  | { kind: "error"; message: string };

export default function GitHubImport({
  client,
  githubLinked,
  projects,
  onClose,
  onImported,
}: Props) {
  const bridge = getGitHubBridge();

  const [statusLoaded, setStatusLoaded] = useState(false);
  const [connected, setConnected] = useState(false);
  const [persisted, setPersisted] = useState(true);
  const [clientId, setClientId] = useState(getSavedClientId);
  const [deviceCode, setDeviceCode] = useState<{
    userCode: string;
    verificationUri: string;
  } | null>(null);
  const [signInError, setSignInError] = useState("");

  const [me, setMe] = useState<GitHubIdentity | null>(null);
  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [loadingRepos, setLoadingRepos] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [urlError, setUrlError] = useState("");
  const [repoStates, setRepoStates] = useState<Record<string, RepoState>>({});
  const signInActive = useRef(false);
  const [connectingLinked, setConnectingLinked] = useState(false);

  useEffect(() => {
    if (!bridge) {
      setStatusLoaded(true);
      return;
    }
    bridge.status().then((s) => {
      setConnected(s.connected);
      setPersisted(s.persisted);
      setStatusLoaded(true);
    });
    return () => {
      if (signInActive.current) bridge.cancelSignIn();
    };
  }, [bridge]);

  const loadAccountOnConnect = useEffectEvent(() => {
    loadAccount();
  });
  useEffect(() => {
    if (connected) loadAccountOnConnect();
  }, [connected]);

  async function loadAccount() {
    setLoadingRepos(true);
    setLoadError("");
    try {
      const [identity, list] = await Promise.all([
        fetchIdentity(),
        fetchRepos(),
      ]);
      setMe(identity);
      setRepos(list);
    } catch (err) {
      setLoadError(bridgeErrorMessage(err));
      const s = await bridge?.status();
      if (s && !s.connected) setConnected(false);
    } finally {
      setLoadingRepos(false);
    }
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    if (!bridge) return;
    setSignInError("");
    const id = clientId.trim();
    saveClientId(id);
    try {
      signInActive.current = true;
      const code = await bridge.startSignIn(id);
      setDeviceCode(code);
      const status = await bridge.finishSignIn();
      setConnected(status.connected);
      setPersisted(status.persisted);
    } catch (err) {
      setSignInError(bridgeErrorMessage(err));
    } finally {
      signInActive.current = false;
      setDeviceCode(null);
    }
  }

  // Re-runs "Sign in with GitHub" for the linked account; lib/auth hands GitHub's token to the
  // main process, so the import is connected afterwards.
  async function handleConnectLinked() {
    if (!bridge) return;
    setSignInError("");
    setConnectingLinked(true);
    try {
      await signInWithGitHub(client);
      const status = await bridge.status();
      if (!status.connected)
        throw new Error(
          "GitHub didn't return access to your repositories. Try again.",
        );
      setConnected(true);
      setPersisted(status.persisted);
    } catch (err) {
      setSignInError(bridgeErrorMessage(err));
    } finally {
      setConnectingLinked(false);
    }
  }

  async function handleCancelSignIn() {
    await bridge?.cancelSignIn();
  }

  async function handleDisconnect() {
    if (!bridge) return;
    await bridge.disconnect();
    setConnected(false);
    setMe(null);
    setRepos([]);
    setRepoStates({});
  }

  async function addRepo(repo: GitHubRepo) {
    if (!me) return;
    const key = repo.full_name;
    setRepoStates((prev) => ({ ...prev, [key]: { kind: "checking" } }));
    try {
      const authorship = await verifyAuthorship(repo, me);
      if (!authorship.ok) {
        setRepoStates((prev) => ({
          ...prev,
          [key]: {
            kind: "rejected",
            message: `${authorship.reason} Not added.`,
          },
        }));
        return;
      }

      const languages = await fetchLanguages(repo);
      const row = buildProjectFromRepo(repo, languages, projects);
      const { data, error } = await client
        .from("projects")
        .insert(row)
        .select()
        .single();
      if (error) {
        setRepoStates((prev) => ({
          ...prev,
          [key]: {
            kind: "error",
            message:
              error.code === "23505"
                ? "A project with this slug already exists."
                : error.message,
          },
        }));
        return;
      }

      setRepoStates((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      const count = `${authorship.commits}${authorship.countIsMinimum ? "+" : ""}`;
      onImported(
        data as ProjectRow,
        `Added "${row.title}" as a draft: ${count} commit${authorship.commits === 1 ? "" : "s"} found by ${authorship.matchedBy}.${
          repo.private ? " Private repo, so no GitHub link was added." : ""
        } Review it and publish when ready.`,
      );
    } catch (err) {
      setRepoStates((prev) => ({
        ...prev,
        [key]: { kind: "error", message: bridgeErrorMessage(err) },
      }));
    }
  }

  async function handleAddByUrl(e: React.FormEvent) {
    e.preventDefault();
    setUrlError("");
    const fullName = parseRepoInput(repoUrl);
    if (!fullName) {
      setUrlError("Enter a GitHub repo URL or owner/name.");
      return;
    }
    try {
      const repo = await fetchRepo(fullName);
      setRepos((prev) =>
        prev.some((r) => r.id === repo.id) ? prev : [repo, ...prev],
      );
      setQuery(repo.name);
      setRepoUrl("");
      if (!findExistingProject(repo, projects)) await addRepo(repo);
    } catch (err) {
      setUrlError(bridgeErrorMessage(err));
    }
  }

  const visibleRepos = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return repos;
    return repos.filter(
      (r) =>
        r.full_name.toLowerCase().includes(q) ||
        (r.description || "").toLowerCase().includes(q),
    );
  }, [repos, query]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 p-6 dark:bg-black/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gh-import-title"
    >
      <div className="flex max-h-full w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xl dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3 dark:border-stone-800">
          <h2
            id="gh-import-title"
            className="flex items-center gap-2 text-sm font-semibold text-stone-900 dark:text-stone-100"
          >
            <Github className="h-4 w-4" />
            Import projects from GitHub
          </h2>
          <div className="flex items-center gap-2">
            {me && (
              <>
                <img
                  src={me.avatarUrl}
                  alt=""
                  className="h-6 w-6 rounded-full"
                />
                <span className="text-xs text-stone-600 dark:text-stone-400">@{me.login}</span>
                <button
                  type="button"
                  onClick={handleDisconnect}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2 py-1 text-xs text-stone-600 hover:bg-stone-100 dark:hover:bg-stone-800 dark:border-stone-800 dark:text-stone-400"
                >
                  <LogOut className="h-3 w-3" />
                  Disconnect
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 dark:text-stone-400"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto p-5">
          {!statusLoaded ? (
            <Loading text="Checking GitHub connection…" />
          ) : !bridge ? (
            <p className="text-sm text-stone-600 dark:text-stone-400">
              GitHub import works in the Portfolio Studio desktop app, not in a
              regular browser tab.
            </p>
          ) : !connected ? (
            deviceCode ? (
              <div className="space-y-4 text-center">
                <p className="text-sm text-stone-600 dark:text-stone-400">
                  Enter this code on GitHub to connect your account. A browser
                  window has opened at{" "}
                  <span className="font-medium">
                    {deviceCode.verificationUri}
                  </span>
                  .
                </p>
                <p className="select-all font-mono text-3xl font-bold tracking-widest text-stone-900 dark:text-stone-100">
                  {deviceCode.userCode}
                </p>
                <div className="flex items-center justify-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Waiting for you to approve on GitHub…
                </div>
                <button
                  type="button"
                  onClick={handleCancelSignIn}
                  className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 dark:border-stone-700 dark:text-stone-300"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-stone-600 dark:text-stone-400">
                  Connect your GitHub account to add repositories you&apos;ve
                  worked on. A repo is only added if your account, name or
                  verified email appears in its commit history.
                </p>
                {githubLinked ? (
                  connectingLinked ? (
                    <div className="flex items-center justify-between rounded-lg border border-stone-200 px-3 py-2 text-xs text-stone-600 dark:border-stone-800 dark:text-stone-400">
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Approve access in your browser…
                      </span>
                      <button
                        type="button"
                        onClick={() => window.studio?.auth.cancelOAuth()}
                        className="font-medium text-stone-700 hover:underline dark:text-stone-300"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={handleConnectLinked}
                        className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 dark:hover:bg-stone-200 dark:bg-stone-100 dark:text-stone-900"
                      >
                        <Github className="h-4 w-4" />
                        Connect with your linked GitHub account
                      </button>
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        Uses the GitHub account linked to your studio sign-in.
                        GitHub asks once more to allow access to your
                        repositories (including private ones); the token is
                        stored encrypted on this computer.
                      </p>
                    </div>
                  )
                ) : (
                  <p className="rounded-lg border border-stone-200 bg-stone-50 p-3 text-xs text-stone-600 dark:border-stone-800 dark:text-stone-400 dark:bg-stone-800/40">
                    Tip: click <b>Link GitHub</b> in the studio header to
                    connect through your sign-in instead, with no setup below.
                  </p>
                )}
                {githubLinked && signInError && (
                  <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                    {signInError}
                  </p>
                )}
                <details className="group" open={!githubLinked}>
                  <summary className="cursor-pointer text-xs font-medium text-stone-500 hover:text-stone-700 dark:hover:text-stone-200 dark:text-stone-400">
                    {githubLinked ? "Or use a separate GitHub OAuth App" : "Connect with a GitHub OAuth App"}
                  </summary>
                  <form onSubmit={handleSignIn} className="mt-3 space-y-4">
                    <details
                      className="rounded-lg border border-stone-200 bg-stone-50 p-3 text-xs text-stone-600 dark:border-stone-800 dark:text-stone-400 dark:bg-stone-800/40"
                      open={!clientId}
                    >
                      <summary className="cursor-pointer font-medium text-stone-700 dark:text-stone-300">
                        One-time setup: GitHub OAuth App
                      </summary>
                      <ol className="mt-2 list-decimal space-y-1 pl-4">
                        <li>
                          On GitHub, open Settings → Developer settings → OAuth
                          Apps → <b>New OAuth App</b>.
                        </li>
                        <li>
                          Any name and homepage URL work; the callback URL
                          isn&apos;t used (enter your site URL).
                        </li>
                        <li>
                          After creating it, tick <b>Enable Device Flow</b> and
                          save.
                        </li>
                        <li>
                          Copy its <b>Client ID</b> below. No client secret is
                          needed.
                        </li>
                      </ol>
                    </details>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300">
                        GitHub OAuth App Client ID
                      </label>
                      <input
                        required
                        value={clientId}
                        onChange={(e) => setClientId(e.target.value)}
                        placeholder="Ov23li..."
                        className="w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-sm dark:border-stone-700"
                      />
                    </div>
                    {!githubLinked && signInError && (
                      <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                        {signInError}
                      </p>
                    )}
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 dark:hover:bg-stone-200 dark:bg-stone-100 dark:text-stone-900"
                    >
                      <Github className="h-4 w-4" />
                      Sign in with GitHub
                    </button>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      Asks for access to your repositories (including private
                      ones) and your verified emails. The token is stored
                      encrypted on this computer.
                    </p>
                  </form>
                </details>
              </div>
            )
          ) : (
            <div className="space-y-4">
              {!persisted && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900 dark:text-amber-200 dark:bg-amber-950/40">
                  This system has no secure keychain, so you&apos;ll need to
                  connect GitHub again next time you open the app.
                </p>
              )}
              <form onSubmit={handleAddByUrl} className="flex gap-2">
                <input
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="Add any repo you contributed to: github.com/owner/repo"
                  className="flex-1 rounded-lg border border-stone-300 px-3 py-2 text-sm dark:border-stone-700"
                />
                <button
                  type="submit"
                  disabled={!me}
                  className="rounded-lg bg-stone-900 px-3 py-2 text-xs font-medium text-white hover:bg-stone-800 disabled:opacity-50 dark:hover:bg-stone-200 dark:bg-stone-100 dark:text-stone-900"
                >
                  Check &amp; add
                </button>
              </form>
              {urlError && (
                <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                  {urlError}
                </p>
              )}

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400 dark:text-stone-500" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search your repositories"
                  className="w-full rounded-lg border border-stone-300 py-2 pl-9 pr-3 text-sm dark:border-stone-700"
                />
              </div>

              {loadingRepos ? (
                <Loading text="Loading your repositories…" />
              ) : loadError ? (
                <div className="space-y-2">
                  <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                    {loadError}
                  </p>
                  <button
                    type="button"
                    onClick={loadAccount}
                    className="text-xs font-medium text-orange-600 hover:underline dark:text-orange-400"
                  >
                    Try again
                  </button>
                </div>
              ) : visibleRepos.length === 0 ? (
                <p className="text-sm text-stone-500 dark:text-stone-400">No repositories match.</p>
              ) : (
                <ul className="divide-y divide-stone-100 rounded-lg border border-stone-200 dark:border-stone-800">
                  {visibleRepos.map((repo) => {
                    const existing = findExistingProject(repo, projects);
                    const state = repoStates[repo.full_name];
                    return (
                      <li
                        key={repo.id}
                        className="flex items-start justify-between gap-3 p-3"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-sm font-medium text-stone-900 dark:text-stone-100">
                              {repo.full_name}
                            </span>
                            {repo.private && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-stone-100 px-1.5 py-0.5 text-[10px] text-stone-600 dark:text-stone-400 dark:bg-stone-950">
                                <Lock className="h-2.5 w-2.5" /> Private
                              </span>
                            )}
                            {repo.fork && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-stone-100 px-1.5 py-0.5 text-[10px] text-stone-600 dark:text-stone-400 dark:bg-stone-950">
                                <GitFork className="h-2.5 w-2.5" /> Fork
                              </span>
                            )}
                            {repo.archived && (
                              <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] text-stone-600 dark:text-stone-400 dark:bg-stone-950">
                                Archived
                              </span>
                            )}
                            <a
                              href={repo.html_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 dark:text-stone-500"
                              aria-label={`Open ${repo.full_name} on GitHub`}
                            >
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                          {repo.description && (
                            <p className="mt-0.5 line-clamp-2 text-xs text-stone-500 dark:text-stone-400">
                              {repo.description}
                            </p>
                          )}
                          {state?.kind === "rejected" && (
                            <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                              {state.message}
                            </p>
                          )}
                          {state?.kind === "error" && (
                            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                              {state.message}
                            </p>
                          )}
                        </div>
                        <div className="shrink-0">
                          {existing ? (
                            <span className="inline-flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              In portfolio
                            </span>
                          ) : state?.kind === "checking" ? (
                            <span className="inline-flex items-center gap-1 text-xs text-stone-500 dark:text-stone-400">
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Checking commits…
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => addRepo(repo)}
                              className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 dark:border-stone-700 dark:text-stone-300"
                            >
                              Check &amp; add
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Loading({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-2 py-6 text-sm text-stone-500 dark:text-stone-400">
      <Loader2 className="h-4 w-4 animate-spin" />
      {text}
    </div>
  );
}
