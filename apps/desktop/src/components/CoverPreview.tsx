import { useState } from "react";
import { CloudUpload, ExternalLink, ImageOff } from "lucide-react";
import { getSiteUrl, isStorageUrl, resolveImageUrl, saveSiteUrl } from "../lib/siteUrl";

interface Props {
  src: string;
  /** Copies the (resolved) image into Supabase Storage. Offered for covers stored elsewhere. */
  onCopy?: (url: string) => void;
  copying?: boolean;
}

/**
 * Preview of a project's cover. Full URLs (Supabase Storage, the web) load directly, GitHub file
 * links as their raw image, and site paths like "/projects/x.jpg" from the user's website,
 * which Studio asks for once.
 */
export default function CoverPreview({ src, onCopy, copying = false }: Props) {
  const [siteUrl, setSiteUrl] = useState(getSiteUrl);
  const [siteInput, setSiteInput] = useState("");
  const [siteError, setSiteError] = useState("");
  const [failedUrl, setFailedUrl] = useState("");

  const resolved = resolveImageUrl(src, siteUrl);

  function handleSaveSite() {
    const saved = saveSiteUrl(siteInput);
    if (!saved) {
      setSiteError("Enter your website's address, e.g. https://example.com");
      return;
    }
    setSiteError("");
    setSiteUrl(saved);
  }

  if (resolved.kind === "needs-site") {
    return (
      <div className="mt-3 space-y-2 rounded-lg border border-dashed border-stone-300 bg-white p-3 dark:border-stone-700 dark:bg-stone-900">
        <p className="text-xs text-stone-600 dark:text-stone-400">
          <code className="rounded bg-stone-100 px-1 dark:bg-stone-950">{resolved.path}</code> is served by your website. Enter its
          address to preview covers like this one.
        </p>
        <div className="flex gap-2">
          <input
            value={siteInput}
            onChange={(e) => setSiteInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleSaveSite();
              }
            }}
            placeholder="https://your-portfolio.com"
            aria-label="Your website address"
            className="flex-1 rounded-lg border border-stone-300 px-3 py-1.5 text-xs dark:border-stone-700"
          />
          <button
            type="button"
            onClick={handleSaveSite}
            className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-stone-800 dark:hover:bg-stone-200 dark:bg-stone-100 dark:text-stone-900"
          >
            Save
          </button>
        </div>
        {siteError && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400">
            {siteError}
          </p>
        )}
      </div>
    );
  }

  if (resolved.kind === "invalid") {
    return (
      <p className="mt-3 text-xs text-stone-500 dark:text-stone-400">
        Use a full image URL (https://…) or a site path starting with “/”.
      </p>
    );
  }

  const failed = failedUrl === resolved.url;
  return (
    <div className="mt-3 flex items-center gap-3">
      {failed ? (
        <div className="flex h-20 w-32 flex-col items-center justify-center gap-1 rounded-lg border border-stone-200 bg-white text-center text-[11px] text-stone-500 dark:border-stone-800 dark:text-stone-400 dark:bg-stone-900">
          <ImageOff className="h-4 w-4" aria-hidden />
          Couldn&apos;t load image
        </div>
      ) : (
        <img
          key={resolved.url}
          src={resolved.url}
          alt="Cover preview"
          onError={() => setFailedUrl(resolved.url)}
          className="h-20 w-32 rounded-lg border border-stone-200 bg-white object-cover dark:border-stone-800 dark:bg-stone-900"
        />
      )}
      <div className="space-y-1">
        <a
          href={resolved.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-xs text-orange-600 hover:underline dark:text-orange-400"
        >
          Open image <ExternalLink className="h-3 w-3" />
        </a>
        {onCopy && !isStorageUrl(resolved.url) && !failed && (
          <button
            type="button"
            onClick={() => onCopy(resolved.url)}
            disabled={copying}
            className="flex items-center gap-1 rounded-md border border-stone-300 bg-white px-2 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-60 dark:hover:bg-stone-800 dark:border-stone-700 dark:text-stone-300 dark:bg-stone-900"
          >
            <CloudUpload className="h-3 w-3" aria-hidden />
            {copying ? "Copying…" : "Copy to Supabase"}
          </button>
        )}
        {src.trim().startsWith("/") && (
          <button
            type="button"
            onClick={() => {
              saveSiteUrl("");
              setSiteUrl("");
              setSiteInput(siteUrl);
            }}
            className="block text-[11px] text-stone-500 hover:text-stone-700 hover:underline dark:hover:text-stone-200 dark:text-stone-400"
          >
            From {siteUrl.replace(/^https?:\/\//, "")} · change
          </button>
        )}
      </div>
    </div>
  );
}
