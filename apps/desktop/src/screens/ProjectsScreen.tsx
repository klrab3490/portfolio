import type { StudioClient } from "../lib/supabase";
import { useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { FolderPlus, Github, Loader2, LogOut, Settings } from "lucide-react";
import type { ProjectRow } from "../lib/projects";
import { emptyForm, formFromProject, payloadFromForm } from "../lib/projectForm";
import { getAuthBridge, linkGitHub } from "../lib/auth";
import {
  useDeleteProject,
  useInvalidateProjects,
  useProjects,
  useSaveProject,
} from "../hooks/useProjects";
import ProjectList from "../components/ProjectList";
import ProjectEditor from "../components/ProjectEditor";
import ConfirmDialog from "../components/ConfirmDialog";
import GitHubImport from "../components/GitHubImport";
import logoUrl from "../assets/logo.svg";

interface Props {
  client: StudioClient;
  /** Supabase URL, so cached projects of another connection are never shown. */
  scope: string;
  session: Session;
  notice: string;
  setNotice: (message: string) => void;
  onOpenSettings: () => void;
  onSignOut: () => void;
}

export default function ProjectsScreen({
  client,
  scope,
  session,
  notice,
  setNotice,
  onOpenSettings,
  onSignOut,
}: Props) {
  const projectsQuery = useProjects(client, scope, true);
  const projects = projectsQuery.data ?? [];
  const saveProject = useSaveProject(client);
  const deleteProject = useDeleteProject(client);
  const invalidateProjects = useInvalidateProjects();

  const [form, setForm] = useState(emptyForm);
  const [slugTouched, setSlugTouched] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showGitHub, setShowGitHub] = useState(false);
  const [linkingGitHub, setLinkingGitHub] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ProjectRow | null>(null);

  const githubLinked = Boolean(session.user.identities?.some((identity) => identity.provider === "github"));
  // A failed load shows in the editor's error box, like any other error.
  const shownError = errorMsg || (projectsQuery.error ? projectsQuery.error.message : "");

  function startNewProject() {
    setForm(emptyForm(projects.length + 1));
    setSlugTouched(false);
    setNotice("");
    setErrorMsg("");
  }

  function editProject(p: ProjectRow) {
    setForm(formFromProject(p));
    setSlugTouched(true);
    setNotice("");
    setErrorMsg("");
  }

  async function handleLinkGitHub() {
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

  async function handleSaveProject(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setNotice("");
    const isNew = !form.id;
    try {
      await saveProject.mutateAsync({ id: form.id, payload: payloadFromForm(form) });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
      return;
    }
    if (isNew) startNewProject();
    setNotice(isNew ? "Project created." : "Project updated.");
  }

  async function handleConfirmDelete() {
    const p = pendingDelete;
    setPendingDelete(null);
    if (!p) return;
    setErrorMsg("");
    try {
      const storageWarning = await deleteProject.mutateAsync(p);
      if (form.id === p.id) startNewProject();
      setNotice(`Deleted "${p.title}".${storageWarning}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <div className="flex h-screen flex-col bg-stone-50 dark:bg-stone-800/40">
      <header className="flex items-center justify-between border-b border-stone-200 bg-white px-6 py-3 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center gap-3">
          <img src={logoUrl} alt="Portfolio Studio" className="h-8 w-8" />
          <div>
            <h1 className="text-base font-bold text-stone-900 dark:text-stone-100">
              Portfolio Studio
            </h1>
            <p className="text-xs text-stone-500 dark:text-stone-400">{session.user.email}</p>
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 dark:border-stone-800 dark:text-stone-300"
          >
            <Github className="h-3.5 w-3.5" />
            Import from GitHub
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="rounded-lg border border-stone-200 p-2 text-stone-600 hover:bg-stone-100 dark:hover:bg-stone-800 dark:border-stone-800 dark:text-stone-400"
            title="Supabase settings"
          >
            <Settings className="h-4 w-4" />
          </button>
          {getAuthBridge() && !githubLinked && (
            <button
              type="button"
              onClick={handleLinkGitHub}
              disabled={linkingGitHub}
              title="Link your GitHub account so you can use Sign in with GitHub"
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-60 dark:hover:bg-stone-800 dark:border-stone-800 dark:text-stone-300"
            >
              {linkingGitHub ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Github className="h-3.5 w-3.5" />}
              {linkingGitHub ? "Linking…" : "Link GitHub"}
            </button>
          )}
          <button
            type="button"
            onClick={onSignOut}
            className="rounded-lg border border-stone-200 p-2 text-stone-600 hover:bg-stone-100 dark:hover:bg-stone-800 dark:border-stone-800 dark:text-stone-400"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      <div className="grid flex-1 grid-cols-12 overflow-hidden">
        <ProjectList
          projects={projects}
          loading={projectsQuery.isPending}
          selectedId={form.id}
          onRefresh={() => {
            setErrorMsg("");
            projectsQuery.refetch();
          }}
          onEdit={editProject}
          onDelete={setPendingDelete}
        />
        <ProjectEditor
          client={client}
          form={form}
          setForm={setForm}
          slugTouched={slugTouched}
          setSlugTouched={setSlugTouched}
          notice={notice}
          errorMsg={shownError}
          saving={saveProject.isPending}
          onSubmit={handleSaveProject}
          onError={setErrorMsg}
          onNotice={setNotice}
        />
      </div>
      {showGitHub && (
        <GitHubImport
          client={client}
          githubLinked={githubLinked}
          projects={projects}
          onClose={() => setShowGitHub(false)}
          onImported={async (project, message) => {
            await invalidateProjects();
            editProject(project);
            setNotice(message);
          }}
        />
      )}
      {pendingDelete && (
        <ConfirmDialog
          title={`Delete "${pendingDelete.title}"?`}
          message="The project and its uploaded cover image are removed. This can't be undone."
          confirmLabel="Delete"
          onConfirm={handleConfirmDelete}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </div>
  );
}
