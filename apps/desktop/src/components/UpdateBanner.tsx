import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { getUpdatesBridge, type UpdateInfo } from "../lib/updates";

/** "Version X is available" notice from the main process's startup check. Dismissed per session. */
export default function UpdateBanner() {
  const [update, setUpdate] = useState<UpdateInfo | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const bridge = getUpdatesBridge();
    if (!bridge) return;
    let cancelled = false;
    bridge
      .get()
      .then((info) => {
        if (!cancelled) setUpdate(info);
      })
      .catch(() => {
        // no notice if the check can't be read
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!update || dismissed) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-stone-200 bg-white py-2 pl-4 pr-2 text-xs text-stone-700 shadow-lg dark:border-stone-800 dark:text-stone-300 dark:bg-stone-900"
    >
      <span>
        Version {update.latestVersion} is available{" "}
        <span className="text-stone-400 dark:text-stone-500">(you have {update.currentVersion})</span>
      </span>
      {/* The main process opens https links in the system browser. */}
      <a
        href={update.url}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 rounded-lg bg-orange-600 px-2.5 py-1 font-medium text-white hover:bg-orange-700"
      >
        <Download className="h-3.5 w-3.5" />
        Download
      </a>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:text-stone-200 dark:hover:bg-stone-800 dark:text-stone-500"
        aria-label="Dismiss update notice"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
