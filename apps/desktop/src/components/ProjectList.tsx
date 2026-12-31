import { Pencil, Star, Trash2 } from "lucide-react";
import type { ProjectRow } from "../lib/projects";

interface Props {
  projects: ProjectRow[];
  loading: boolean;
  selectedId: string;
  onRefresh: () => void;
  onEdit: (project: ProjectRow) => void;
  onDelete: (project: ProjectRow) => void;
}

export default function ProjectList({ projects, loading, selectedId, onRefresh, onEdit, onDelete }: Props) {
  return (
    <aside className="col-span-4 overflow-y-auto border-r border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
          Projects ({projects.length})
        </h2>
        <button
          type="button"
          onClick={onRefresh}
          className="text-xs font-medium text-orange-600 hover:underline dark:text-orange-400"
        >
          Refresh
        </button>
      </div>

      {loading ? (
        <p className="py-8 text-center text-xs text-stone-500 dark:text-stone-400">
          Loading projects...
        </p>
      ) : projects.length === 0 ? (
        <p className="py-8 text-center text-xs text-stone-500 dark:text-stone-400">
          No projects yet. Create your first one on the right.
        </p>
      ) : (
        <div className="space-y-2">
          {projects.map((p) => (
            <div
              key={p.id}
              className={`rounded-xl border p-3 transition-colors ${
                selectedId === p.id
                  ? "border-orange-500 bg-orange-50/40 dark:bg-orange-950/30"
                  : "border-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800/60 dark:border-stone-800"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onEdit(p)}
                  className="flex-1 text-left"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                      {p.title}
                    </span>
                    {p.featured && (
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                    {p.category} · {p.year} ·{" "}
                    {p.is_published ? "Published" : "Draft"}
                  </p>
                </button>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onEdit(p)}
                    className="rounded p-1 text-stone-500 hover:bg-stone-200/60 dark:hover:bg-stone-700/60 dark:text-stone-400"
                    title="Edit"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(p)}
                    className="rounded p-1 text-stone-500 hover:bg-red-100 hover:text-red-600 dark:hover:text-red-400 dark:hover:bg-red-950/60 dark:text-stone-400"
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
  );
}
