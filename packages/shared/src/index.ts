import type { Database } from "./database";

export type { Database } from "./database";
export { toRawGitHubUrl } from "./images";

type PublicTables = Database["public"]["Tables"];

/** A full row of the `projects` table, as Portfolio Studio reads and writes it. */
export type ProjectRow = Omit<PublicTables["projects"]["Row"], "created_at" | "updated_at">;

/** Insert/update payload for `projects`. */
export type ProjectInsert = PublicTables["projects"]["Insert"];

/** The columns the public website selects (no storage path or timestamps). */
export type Project = Omit<ProjectRow, "image_path">;
