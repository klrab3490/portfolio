import { useMemo, useState } from "react";
import { ImageIcon, Pencil, RefreshCw, Search, Star, Trash2 } from "lucide-react";
import type { ProjectRow } from "../lib/projects";
import { getSiteUrl, resolveImageUrl } from "../lib/siteUrl";
import { fieldClass } from "../lib/ui";

interface Props {
  projects: ProjectRow[];
  loading: boolean;
  selectedId: string;
  onRefresh: () => void;
  onEdit: (project: ProjectRow) => void;
  onDelete: (project: ProjectRow) => void;
}

function Thumbnail({ src }: { src: string | null }) {
  const [failed, setFailed] = useState(false);
  const resolved = src ? resolveImageUrl(src, getSiteUrl()) : null;
  if (!resolved || resolved.kind !== "url" || failed) {
    return (
      <div className="flex h-11 w-16 shrink-0 items-center justify-center rounded-md border border-stone-200 bg-stone-100 text-stone-400 dark:border-stone-800 dark:bg-stone-800 dark:text-stone-500">
        <ImageIcon className="h-4 w-4" aria-hidden />
      </div>
    );
  }
  return (
    <img
      src={resolved.url}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-11 w-16 shrink-0 rounded-md border border-stone-200 bg-stone-100 object-cover dark:border-stone-800 dark:bg-stone-800"
    />
  );
}

export default function ProjectList({ projects, loading, selectedId, onRefresh, onEdit, onDelete }: Props) {
  const [query, setQuery] = useState("");
  const drafts = projects.filter((p) => !p.is_published).length;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((p) =>
      [p.title, p.category, p.year, ...(p.tech_stack ?? [])].some((v) => v?.toLowerCase().includes(q))
    );
  }, [projects, query]);

  return (
    <aside className="col-span-4 flex flex-col overflow-hidden border-r border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
      <div className="space-y-3 border-b border-stone-200 p-4 dark:border-stone-800">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Projects <span className="text-stone-400 dark:text-stone-500">· {projects.length}</span>
            {drafts > 0 && <span className="ml-1 normal-case tracking-normal text-amber-600 dark:text-amber-400">({drafts} draft{drafts === 1 ? "" : "s"})</span>}
          </h2>
          <button
            type="button"
            onClick={onRefresh}
            title="Reload projects"
            className="rounded-md p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-200"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden />
            <span className="sr-only">Refresh</span>
          </button>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title, category or tech"
            aria-label="Search projects"
            className={`${fieldClass} py-1.5 pl-8 text-xs`}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {loading ? (
          <p className="py-8 text-center text-xs text-stone-500 dark:text-stone-400">Loading projects...</p>
        ) : projects.length === 0 ? (
          <p className="py-8 text-center text-xs text-stone-500 dark:text-stone-400">
            No projects yet. Create your first one on the right.
          </p>
        ) : shown.length === 0 ? (
          <p className="py-8 text-center text-xs text-stone-500 dark:text-stone-400">No projects match “{query}”.</p>
        ) : (
          <ul className="space-y-1.5">
            {shown.map((p) => {
              const selected = selectedId === p.id;
              return (
                <li
                  key={p.id}
                  className={`group relative flex items-center gap-3 rounded-xl border p-2 transition-colors ${
                    selected
                      ? "border-orange-400 bg-orange-50 dark:border-orange-500/60 dark:bg-orange-950/30"
                      : "border-transparent hover:border-stone-200 hover:bg-stone-50 dark:hover:border-stone-800 dark:hover:bg-stone-800/60"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onEdit(p)}
                    aria-current={selected ? "true" : undefined}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <Thumbnail src={p.image_url} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-stone-900 dark:text-stone-100">{p.title}</span>
                        {p.featured && (
                          <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-500" aria-label="Featured" />
                        )}
                      </span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
                        {p.category} · {p.year}
                        {!p.is_published && (
                          <span className="rounded bg-amber-100 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                            Draft
                          </span>
                        )}
                      </span>
                    </span>
                  </button>

                  <div
                    className={`flex items-center gap-0.5 transition-opacity ${
                      selected ? "opacity-100" : "opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onEdit(p)}
                      className="rounded-md p-1.5 text-stone-500 hover:bg-stone-200/70 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-stone-700/60 dark:hover:text-stone-200"
                      title="Edit"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(p)}
                      className="rounded-md p-1.5 text-stone-500 hover:bg-red-100 hover:text-red-600 dark:text-stone-400 dark:hover:bg-red-950/60 dark:hover:text-red-400"
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
