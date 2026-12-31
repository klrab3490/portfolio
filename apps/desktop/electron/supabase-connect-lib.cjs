// Pure helpers for "Connect with Supabase" (electron/supabase-connect.cjs); unit-tested.
const { createHash, randomBytes } = require("node:crypto");

/** PKCE verifier + S256 challenge (RFC 7636), and a random state value. */
function createPkce() {
  const verifier = randomBytes(48).toString("base64url"); // 64 chars
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const state = randomBytes(24).toString("base64url");
  return { verifier, challenge, state };
}

/** Supabase project refs are 20 lowercase letters. */
function isProjectRef(ref) {
  return typeof ref === "string" && /^[a-z]{20}$/.test(ref);
}

function projectUrl(ref) {
  return `https://${ref}.supabase.co`;
}

/**
 * The key Studio may use from a project's API keys: a publishable key, else the legacy anon key.
 * Secret and service_role keys are never returned.
 */
function pickPublicKey(keys) {
  if (!Array.isArray(keys)) return null;
  const usable = keys.filter((k) => k && typeof k.api_key === "string" && k.api_key.length > 0);
  const publishable = usable.find((k) => k.type === "publishable" && k.api_key.startsWith("sb_publishable_"));
  if (publishable) return publishable.api_key;
  const anon = usable.find((k) => k.type === "legacy" && k.name === "anon");
  return anon ? anon.api_key : null;
}

/** Keeps the fields Studio shows from GET /v1/projects, sorted by name. */
function summarizeProjects(projects) {
  if (!Array.isArray(projects)) return [];
  return projects
    .filter((p) => p && isProjectRef(p.ref ?? p.id))
    .map((p) => ({
      ref: p.ref ?? p.id,
      name: String(p.name ?? p.ref ?? p.id),
      organization: String(p.organization_slug ?? p.organization_id ?? ""),
      region: String(p.region ?? ""),
      status: String(p.status ?? ""),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

module.exports = { createPkce, isProjectRef, projectUrl, pickPublicKey, summarizeProjects };
