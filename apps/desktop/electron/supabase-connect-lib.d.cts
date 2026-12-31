export interface SupabaseProjectSummary {
  ref: string;
  name: string;
  organization: string;
  region: string;
  status: string;
}
export function createPkce(): { verifier: string; challenge: string; state: string };
export function isProjectRef(ref: unknown): boolean;
export function projectUrl(ref: string): string;
export function pickPublicKey(keys: unknown): string | null;
export function summarizeProjects(projects: unknown): SupabaseProjectSummary[];
