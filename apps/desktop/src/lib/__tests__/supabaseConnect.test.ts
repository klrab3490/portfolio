import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  createPkce,
  isProjectRef,
  pickPublicKey,
  projectUrl,
  summarizeProjects,
} from "../../../electron/supabase-connect-lib.cjs";
import { preferredProject } from "../supabaseConnect";

describe("createPkce", () => {
  it("makes an RFC 7636 verifier with its S256 challenge", () => {
    const { verifier, challenge, state } = createPkce();
    expect(verifier).toMatch(/^[A-Za-z0-9_-]{43,128}$/);
    expect(challenge).toBe(createHash("sha256").update(verifier).digest("base64url"));
    expect(state.length).toBeGreaterThanOrEqual(32);
    expect(createPkce().verifier).not.toBe(verifier);
  });
});

describe("project refs", () => {
  it("accepts only 20 lowercase letters", () => {
    expect(isProjectRef("xizwtwbzpzbihwrnzcqb")).toBe(true);
    expect(isProjectRef("xizwtwbzpzbihwrnzcq")).toBe(false);
    expect(isProjectRef("../../v1/organizations")).toBe(false);
    expect(isProjectRef(undefined)).toBe(false);
  });

  it("builds the project URL", () => {
    expect(projectUrl("xizwtwbzpzbihwrnzcqb")).toBe("https://xizwtwbzpzbihwrnzcqb.supabase.co");
  });
});

describe("pickPublicKey", () => {
  const anon = { name: "anon", type: "legacy", api_key: "eyJanon" };
  const service = { name: "service_role", type: "legacy", api_key: "eyJservice" };
  const secret = { name: "default", type: "secret", api_key: "sb_secret_abc" };
  const publishable = { name: "default", type: "publishable", api_key: "sb_publishable_abc" };

  it("prefers the publishable key", () => {
    expect(pickPublicKey([service, anon, secret, publishable])).toBe("sb_publishable_abc");
  });

  it("falls back to the legacy anon key", () => {
    expect(pickPublicKey([service, anon, secret])).toBe("eyJanon");
  });

  it("never returns a secret or service_role key", () => {
    expect(pickPublicKey([service, secret])).toBeNull();
    expect(pickPublicKey([{ ...secret, type: "publishable" }])).toBeNull();
    expect(pickPublicKey("nope")).toBeNull();
  });
});

describe("projects", () => {
  const raw = [
    { ref: "bbbbbbbbbbbbbbbbbbbb", name: "zeta", organization_slug: "org", region: "us-east-1", status: "ACTIVE_HEALTHY" },
    { id: "aaaaaaaaaaaaaaaaaaaa", name: "My Portfolio", organization_id: "org" },
    { ref: "bad", name: "broken" },
  ];

  it("keeps valid projects, sorted by name", () => {
    const list = summarizeProjects(raw);
    expect(list.map((p) => p.ref)).toEqual(["aaaaaaaaaaaaaaaaaaaa", "bbbbbbbbbbbbbbbbbbbb"]);
    expect(list[1]).toMatchObject({ name: "zeta", organization: "org", status: "ACTIVE_HEALTHY" });
  });

  it("preselects the portfolio project", () => {
    expect(preferredProject(summarizeProjects(raw))).toBe("aaaaaaaaaaaaaaaaaaaa");
    expect(preferredProject([])).toBe("");
  });
});
