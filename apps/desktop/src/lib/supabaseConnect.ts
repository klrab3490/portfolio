// Bridge to electron/supabase-connect.cjs (exposed by electron/preload.cjs).
export interface SupabaseProjectSummary {
  ref: string;
  name: string;
  organization: string;
  region: string;
  status: string;
}

export interface SupabaseConnectBridge {
  /** Signs in to Supabase in the browser and lists the projects shared with Studio. */
  connect(): Promise<SupabaseProjectSummary[]>;
  /** The chosen project's URL and publishable (or anon) key. Ends the Supabase sign-in. */
  projectConfig(ref: string): Promise<{ url: string; key: string }>;
  cancel(): Promise<void>;
}

/** Undefined outside the desktop app, or in an older main process without the feature. */
export function getSupabaseConnectBridge(): SupabaseConnectBridge | undefined {
  return window.studio?.supabase;
}

/** The project to preselect: one named like the portfolio, else the first. */
export function preferredProject(projects: SupabaseProjectSummary[]): string {
  return (projects.find((p) => /portfolio/i.test(p.name)) ?? projects[0])?.ref ?? "";
}
