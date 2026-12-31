import { useState } from "react";
import { Loader2 } from "lucide-react";
import { bridgeErrorMessage } from "../lib/github";
import {
  getSupabaseConnectBridge,
  preferredProject,
  type SupabaseProjectSummary,
} from "../lib/supabaseConnect";
import {
  createDesktopSupabaseClient,
  getSavedSupabaseConfig,
  saveSupabaseConfig,
  verifySupabaseConnection,
  type StudioClient,
} from "../lib/supabase";

interface Props {
  /** Shows a Cancel button (there is a working connection to go back to). */
  onCancel?: () => void;
  onConnected: (client: StudioClient, url: string) => void;
}

export default function ConnectScreen({ onCancel, onConnected }: Props) {
  const [initial] = useState(getSavedSupabaseConfig);
  const [supabaseUrl, setSupabaseUrl] = useState(initial.url);
  const [supabaseKey, setSupabaseKey] = useState(initial.key);
  const [connecting, setConnecting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // "Connect with Supabase": idle → waiting for the browser → picking a project → reading its key.
  const bridge = getSupabaseConnectBridge();
  const [oauthStep, setOauthStep] = useState<"idle" | "browser" | "pick" | "reading">("idle");
  const [projects, setProjects] = useState<SupabaseProjectSummary[]>([]);
  const [chosenRef, setChosenRef] = useState("");
  const busy = connecting || oauthStep === "browser" || oauthStep === "reading";

  /** Verifies, then saves, so a bad URL or key can't break the next launch. */
  async function applyConfig(url: string, key: string): Promise<boolean> {
    const nextClient = createDesktopSupabaseClient(url, key);
    if (!nextClient) {
      setErrorMsg("Enter a valid http(s) Supabase URL and key.");
      return false;
    }
    setConnecting(true);
    const result = await verifySupabaseConnection(url, key);
    setConnecting(false);
    if (!result.ok) {
      setErrorMsg(result.error);
      return false;
    }
    saveSupabaseConfig(url, key);
    onConnected(nextClient, url.trim());
    return true;
  }

  async function handleSaveConfig(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    await applyConfig(supabaseUrl, supabaseKey);
  }

  async function startSupabaseConnect() {
    if (!bridge) return;
    setErrorMsg("");
    setOauthStep("browser");
    try {
      const list = await bridge.connect();
      setProjects(list);
      setChosenRef(preferredProject(list));
      setOauthStep("pick");
    } catch (err) {
      setOauthStep("idle");
      const message = bridgeErrorMessage(err);
      if (message !== "Sign-in cancelled.") setErrorMsg(message);
    }
  }

  async function useChosenProject() {
    if (!bridge || !chosenRef) return;
    setErrorMsg("");
    setOauthStep("reading");
    try {
      const { url, key } = await bridge.projectConfig(chosenRef);
      setSupabaseUrl(url);
      setSupabaseKey(key);
      if (!(await applyConfig(url, key))) setOauthStep("idle");
    } catch (err) {
      setOauthStep("idle");
      setErrorMsg(bridgeErrorMessage(err));
    }
  }

  function cancelSupabaseConnect() {
    void bridge?.cancel();
    setOauthStep("idle");
    setProjects([]);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-100 p-6">
      <form
        onSubmit={handleSaveConfig}
        className="w-full max-w-md space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
      >
        <h1 className="text-xl font-bold text-stone-900">
          Connect Supabase Project
        </h1>
        {bridge && (
          <div className="space-y-3 rounded-xl border border-stone-200 bg-stone-50 p-4">
            {oauthStep === "pick" ? (
              <>
                <label htmlFor="supabase-project" className="block text-xs font-medium text-stone-700">
                  Choose your portfolio&apos;s project
                </label>
                <select
                  id="supabase-project"
                  value={chosenRef}
                  onChange={(e) => setChosenRef(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                >
                  {projects.map((p) => (
                    <option key={p.ref} value={p.ref}>
                      {p.name}
                      {p.organization ? ` · ${p.organization}` : ""}
                      {p.status && p.status !== "ACTIVE_HEALTHY" ? ` (${p.status.toLowerCase().replaceAll("_", " ")})` : ""}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={useChosenProject}
                    disabled={!chosenRef || busy}
                    className="flex-1 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
                  >
                    Use this project
                  </button>
                  <button
                    type="button"
                    onClick={cancelSupabaseConnect}
                    className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700"
                  >
                    Cancel
                  </button>
                </div>
              </>
            ) : oauthStep === "browser" ? (
              <div className="flex items-center justify-between gap-3">
                <p className="flex items-center gap-2 text-sm text-stone-700">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  Approve Portfolio Studio in your browser…
                </p>
                <button
                  type="button"
                  onClick={cancelSupabaseConnect}
                  className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-medium text-stone-700"
                >
                  Cancel
                </button>
              </div>
            ) : oauthStep === "reading" ? (
              <p className="flex items-center gap-2 text-sm text-stone-700">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                Reading the project&apos;s keys…
              </p>
            ) : (
              <>
                <button
                  type="button"
                  onClick={startSupabaseConnect}
                  disabled={busy}
                  className="w-full rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  Connect with Supabase
                </button>
                <p className="text-xs text-stone-500">
                  Sign in to Supabase and pick the project. Studio fills in the URL and publishable key; it
                  never keeps your Supabase login or secret keys.
                </p>
              </>
            )}
          </div>
        )}
        <p className="text-sm text-stone-600">
          {bridge ? "Or enter them yourself: the" : "Enter the"} Project URL and Publishable/Anon Key from your
          portfolio&apos;s Supabase account.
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
            disabled={busy}
            className="flex-1 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800"
          >
            {connecting ? "Checking connection…" : "Save connection"}
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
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
