import { slugify, type ProjectRow } from "./projects";

// ---- Bridge to the Electron main process (see electron/preload.cjs) ----

export interface GitHubStatus {
  connected: boolean;
  persisted: boolean;
}

interface GitHubResponse<T> {
  status: number;
  data: T;
  link: string | null;
}

interface GitHubBridge {
  status(): Promise<GitHubStatus>;
  startSignIn(clientId: string): Promise<{ userCode: string; verificationUri: string }>;
  finishSignIn(): Promise<GitHubStatus>;
  cancelSignIn(): Promise<void>;
  disconnect(): Promise<GitHubStatus>;
  setToken(token: string): Promise<GitHubStatus>;
  get<T = unknown>(apiPath: string): Promise<GitHubResponse<T>>;
}

declare global {
  interface Window {
    studio?: {
      github: GitHubBridge;
      auth: import("./auth").AuthBridge;
      updates?: import("./updates").UpdatesBridge;
      images?: { fetch(url: string): Promise<{ type: string; data: Uint8Array }> };
    };
  }
}

/** Undefined outside the desktop app (e.g. the Vite page opened in a normal browser). */
export function getGitHubBridge(): GitHubBridge | undefined {
  return window.studio?.github;
}

/** Electron's IPC wraps thrown errors as "Error invoking remote method '…': Error: <message>". */
export function bridgeErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  return raw.replace(/^Error invoking remote method '[^']+': (Error: )?/, "");
}

const CLIENT_ID_KEY = "portfolio_studio_github_client_id";

export function getSavedClientId(): string {
  return localStorage.getItem(CLIENT_ID_KEY) || "";
}

export function saveClientId(value: string) {
  localStorage.setItem(CLIENT_ID_KEY, value.trim());
}

// ---- GitHub data ----

export interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  owner: { login: string };
  html_url: string;
  description: string | null;
  homepage: string | null;
  private: boolean;
  fork: boolean;
  archived: boolean;
  topics?: string[];
  created_at: string;
  pushed_at: string | null;
}

export interface GitHubIdentity {
  login: string;
  name: string | null;
  avatarUrl: string;
  /** Verified emails (plus the public profile email), lower-cased. */
  emails: string[];
}

interface CommitSummary {
  author: { login: string } | null;
  committer: { login: string } | null;
  commit: {
    author: { name?: string; email?: string } | null;
    committer: { name?: string; email?: string } | null;
  };
}

async function get<T>(apiPath: string): Promise<GitHubResponse<T>> {
  const bridge = getGitHubBridge();
  if (!bridge) throw new Error("GitHub is only available in the desktop app.");
  return bridge.get<T>(apiPath);
}

function apiError(res: GitHubResponse<unknown>, what: string): Error {
  const message = (res.data as { message?: string } | null)?.message;
  if (res.status === 401) return new Error("GitHub sign-in expired. Connect GitHub again.");
  if (res.status === 403 && /rate limit/i.test(message || "")) {
    return new Error("GitHub rate limit reached. Try again in a few minutes.");
  }
  return new Error(`Couldn't ${what} (GitHub HTTP ${res.status}${message ? `: ${message}` : ""}).`);
}

export async function fetchIdentity(): Promise<GitHubIdentity> {
  const user = await get<{ login: string; name: string | null; avatar_url: string; email: string | null }>("/user");
  if (user.status !== 200) throw apiError(user, "load your GitHub profile");

  const emails = new Set<string>();
  if (user.data.email) emails.add(user.data.email.toLowerCase());
  const list = await get<{ email: string; verified: boolean }[]>("/user/emails?per_page=100");
  if (list.status === 200 && Array.isArray(list.data)) {
    for (const e of list.data) if (e.verified) emails.add(e.email.toLowerCase());
  }

  return {
    login: user.data.login,
    name: user.data.name,
    avatarUrl: user.data.avatar_url,
    emails: [...emails],
  };
}

/** Repos the user owns, collaborates on, or can access through an organization; most recently pushed first. */
export async function fetchRepos(maxPages = 10): Promise<GitHubRepo[]> {
  const repos: GitHubRepo[] = [];
  for (let page = 1; page <= maxPages; page++) {
    const res = await get<GitHubRepo[]>(
      `/user/repos?per_page=100&page=${page}&sort=pushed&affiliation=owner,collaborator,organization_member`
    );
    if (res.status !== 200) throw apiError(res, "list your repositories");
    repos.push(...res.data);
    if (res.data.length < 100) break;
  }
  return repos;
}

/** Accepts "owner/repo", "https://github.com/owner/repo(.git)" or "git@github.com:owner/repo.git". */
export function parseRepoInput(input: string): string | null {
  const value = input.trim();
  const match =
    value.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:[/?#].*)?$/i) ||
    value.match(/^git@github\.com:([\w.-]+)\/([\w.-]+?)(?:\.git)?$/i) ||
    value.match(/^([\w.-]+)\/([\w.-]+)$/);
  return match ? `${match[1]}/${match[2]}` : null;
}

export async function fetchRepo(fullName: string): Promise<GitHubRepo> {
  const res = await get<GitHubRepo>(`/repos/${fullName}`);
  if (res.status === 404) throw new Error(`Repository ${fullName} not found, or your GitHub account can't see it.`);
  if (res.status !== 200) throw apiError(res, `load ${fullName}`);
  return res.data;
}

// ---- Authorship check ----

export interface AuthorshipResult {
  ok: boolean;
  /** Commits found for the user. With `countIsMinimum`, the real number may be higher. */
  commits: number;
  countIsMinimum: boolean;
  matchedBy: string;
  reason?: string;
}

/** Commit count from a per_page=1 response: the "last" page number in the Link header. */
function countFromLink(res: GitHubResponse<unknown[]>): number {
  const last = res.link?.match(/[?&]page=(\d+)>;\s*rel="last"/);
  if (last) return Number(last[1]);
  return Array.isArray(res.data) ? res.data.length : 0;
}

/**
 * Checks that the connected user appears in the repo's commit history, by
 * 1. their GitHub account (commits linked to their login),
 * 2. any of their verified emails,
 * 3. their GitHub name, login or email in the author/committer of the latest 100 commits.
 */
export async function verifyAuthorship(repo: GitHubRepo, me: GitHubIdentity): Promise<AuthorshipResult> {
  const base = `/repos/${repo.full_name}/commits`;

  // GitHub can time out (5xx) searching very large histories; fall through to the other checks then.
  let searchTimedOut = false;
  const tryAuthor = async (author: string) => {
    const res = await get<CommitSummary[]>(`${base}?author=${encodeURIComponent(author)}&per_page=1`);
    if (res.status === 409) return "empty" as const; // repository has no commits
    if (res.status >= 500) {
      searchTimedOut = true;
      return 0;
    }
    if (res.status !== 200) throw apiError(res, `read commits of ${repo.full_name}`);
    return countFromLink(res);
  };

  const byLogin = await tryAuthor(me.login);
  if (byLogin === "empty") {
    return { ok: false, commits: 0, countIsMinimum: false, matchedBy: "", reason: "This repository has no commits yet." };
  }
  if (byLogin > 0) {
    return { ok: true, commits: byLogin, countIsMinimum: false, matchedBy: `GitHub account @${me.login}` };
  }

  for (const email of me.emails) {
    const byEmail = await tryAuthor(email);
    if (typeof byEmail === "number" && byEmail > 0) {
      return { ok: true, commits: byEmail, countIsMinimum: false, matchedBy: `email ${email}` };
    }
  }

  const recent = await get<CommitSummary[]>(`${base}?per_page=100`);
  if (recent.status === 200 && Array.isArray(recent.data)) {
    const login = me.login.toLowerCase();
    const name = me.name?.trim().toLowerCase() || "";
    const emails = new Set(me.emails);
    const isMe = (person?: { name?: string; email?: string } | null) => {
      if (!person) return false;
      const n = person.name?.trim().toLowerCase() || "";
      const e = person.email?.trim().toLowerCase() || "";
      return (name && n === name) || n === login || (e && emails.has(e));
    };
    const mine = recent.data.filter(
      (c) =>
        c.author?.login?.toLowerCase() === login ||
        c.committer?.login?.toLowerCase() === login ||
        isMe(c.commit.author) ||
        isMe(c.commit.committer)
    ).length;
    if (mine > 0) {
      return { ok: true, commits: mine, countIsMinimum: true, matchedBy: "your name in the commit history" };
    }
  }

  return {
    ok: false,
    commits: 0,
    countIsMinimum: false,
    matchedBy: "",
    reason: searchTimedOut
      ? `GitHub couldn't search the full history of ${repo.full_name} (too large), and none of its latest 100 commits are yours.`
      : `No commits by @${me.login}${me.name ? ` (${me.name})` : ""} or your verified emails were found in ${repo.full_name}.`,
  };
}

// ---- Repo → portfolio project ----

export function findExistingProject(repo: GitHubRepo, projects: ProjectRow[]): ProjectRow | undefined {
  const url = repo.html_url.toLowerCase();
  const slug = slugify(repo.name);
  return projects.find((p) => p.github_url?.toLowerCase() === url || p.slug === slug);
}

export function titleFromName(name: string): string {
  return name
    .replace(/[-_.]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

const CATEGORY_TOPICS: [string, string[]][] = [
  ["Mobile", ["android", "ios", "flutter", "react-native", "kotlin", "swift", "expo", "mobile"]],
  ["Hardware", ["arduino", "esp32", "esp8266", "iot", "raspberry-pi", "embedded", "hardware", "microcontroller"]],
  ["AI", ["ai", "machine-learning", "deep-learning", "llm", "nlp", "computer-vision", "ml", "pytorch", "tensorflow"]],
  ["Desktop", ["electron", "tauri", "desktop", "desktop-app"]],
  ["Tooling", ["cli", "tool", "tooling", "devtools", "library", "sdk"]],
];

export function guessCategory(repo: GitHubRepo, languages: string[]): string {
  const tags = new Set([...(repo.topics || []), ...languages.map((l) => l.toLowerCase())]);
  for (const [category, topics] of CATEGORY_TOPICS) {
    if (topics.some((t) => tags.has(t))) return category;
  }
  if (tags.has("kotlin") || tags.has("swift") || tags.has("dart")) return "Mobile";
  if (tags.has("c++") && tags.has("c")) return "Hardware";
  return "Web";
}

export async function fetchLanguages(repo: GitHubRepo): Promise<string[]> {
  const res = await get<Record<string, number>>(`/repos/${repo.full_name}/languages`);
  if (res.status !== 200 || !res.data) return [];
  return Object.entries(res.data)
    .sort((a, b) => b[1] - a[1])
    .map(([lang]) => lang)
    .slice(0, 6);
}

/** Draft project row for a repo. Private repos get no GitHub link, since visitors couldn't open it. */
export function buildProjectFromRepo(
  repo: GitHubRepo,
  languages: string[],
  projects: ProjectRow[]
): Omit<ProjectRow, "id"> {
  const description = repo.description?.trim() || "";
  const tagline = description.length > 120 ? `${description.slice(0, 117).trimEnd()}…` : description;
  const homepage = repo.homepage?.trim();

  return {
    slug: slugify(repo.name) || `repo-${repo.id}`,
    title: titleFromName(repo.name),
    tagline,
    description,
    category: guessCategory(repo, languages),
    tech_stack: languages,
    image_url: null,
    image_path: null,
    github_url: repo.private ? null : repo.html_url,
    live_url: homepage && /^https?:\/\//i.test(homepage) ? homepage : null,
    featured: false,
    sort_order: projects.reduce((max, p) => Math.max(max, p.sort_order), 0) + 1,
    is_published: false,
    year: (repo.created_at || new Date().toISOString()).slice(0, 4),
  };
}
