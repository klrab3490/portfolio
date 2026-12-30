import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ProjectRow } from "../lib/projects";

export const PROJECT_ASSETS_BUCKET = "project-assets";

/** Every projects query starts with this, so one invalidation refreshes them all. */
export const projectsKey = ["projects"] as const;

export type ProjectPayload = Omit<ProjectRow, "id">;

/** The studio's projects, featured first. `scope` (the Supabase URL) keeps projects apart. */
export function useProjects(client: SupabaseClient | null, scope: string, enabled: boolean) {
  return useQuery({
    queryKey: [...projectsKey, scope],
    enabled: enabled && client !== null,
    queryFn: async () => {
      const { data, error } = await client!
        .from("projects")
        .select("*")
        .order("featured", { ascending: false })
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return (data as ProjectRow[]) || [];
    },
  });
}

/** Refetches the project list (after an import, for example). */
export function useInvalidateProjects() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: projectsKey });
}

/** Creates (no id) or updates (with id) a project. */
export function useSaveProject(client: SupabaseClient) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: ProjectPayload }) => {
      const result = id
        ? await client.from("projects").update(payload).eq("id", id)
        : await client.from("projects").insert(payload);
      if (result.error) throw new Error(result.error.message);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: projectsKey }),
  });
}

/**
 * Deletes a project, then its cover image. Resolves with a warning if only the image
 * couldn't be removed.
 */
export function useDeleteProject(client: SupabaseClient) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (project: ProjectRow): Promise<string> => {
      const { error } = await client.from("projects").delete().eq("id", project.id);
      if (error) throw new Error(error.message);
      // Remove the image only once the row is gone, so a failed delete never leaves a broken cover.
      if (project.image_path) {
        const { error: storageError } = await client.storage
          .from(PROJECT_ASSETS_BUCKET)
          .remove([project.image_path]);
        if (storageError) return ` Its image could not be removed from storage: ${storageError.message}`;
      }
      return "";
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: projectsKey }),
  });
}
