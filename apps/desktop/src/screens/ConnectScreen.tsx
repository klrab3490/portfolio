import { useState } from "react";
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
    onConnected(nextClient, supabaseUrl.trim());
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-100 p-6 dark:bg-stone-950">
      <form
        onSubmit={handleSaveConfig}
        className="w-full max-w-md space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900"
      >
        <h1 className="text-xl font-bold text-stone-900 dark:text-stone-100">
          Connect Supabase Project
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-400">
          Enter the Project URL and Publishable/Anon Key from your portfolio&apos;s Supabase account.
        </p>
        <div>
          <label className="mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300">
            Supabase URL
          </label>
          <input
            type="url"
            required
            value={supabaseUrl}
            onChange={(e) => setSupabaseUrl(e.target.value)}
            placeholder="https://xxxxx.supabase.co"
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm dark:border-stone-700"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-stone-700 dark:text-stone-300">
            Publishable / Anon Key
          </label>
          <input
            type="password"
            required
            value={supabaseKey}
            onChange={(e) => setSupabaseKey(e.target.value)}
            placeholder="sb_publishable_... or eyJ..."
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm dark:border-stone-700"
          />
        </div>
        {errorMsg && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {errorMsg}
          </p>
        )}
        <div className="flex gap-2">
          <button
            type="submit"
            className="flex-1 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 dark:hover:bg-stone-200 dark:bg-stone-100 dark:text-stone-900"
          >
            {connecting ? "Checking connection…" : "Save connection"}
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 dark:border-stone-700 dark:text-stone-300"
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
