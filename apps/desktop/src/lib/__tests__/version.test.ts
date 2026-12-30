import { describe, expect, it } from "vitest";
import { compareVersions, isNewerRelease, versionFromTag } from "../../../electron/version.cjs";

describe("versionFromTag", () => {
  it("reads the release workflow's desktop-v tags", () => {
    expect(versionFromTag("desktop-v3.1.0")).toBe("3.1.0");
    expect(versionFromTag("desktop-v10.0.2-beta.1")).toBe("10.0.2-beta.1");
  });

  it("accepts plain v-prefixed and bare versions", () => {
    expect(versionFromTag("v3.1.0")).toBe("3.1.0");
    expect(versionFromTag("3.1.0")).toBe("3.1.0");
  });

  it("rejects other tags", () => {
    expect(versionFromTag("web-v3.1.0")).toBeNull();
    expect(versionFromTag("desktop-v3.1")).toBeNull();
    expect(versionFromTag("latest")).toBeNull();
    expect(versionFromTag(undefined)).toBeNull();
    expect(versionFromTag(42)).toBeNull();
  });
});

describe("compareVersions", () => {
  it("compares numerically, not as strings", () => {
    expect(compareVersions("3.10.0", "3.9.0")).toBeGreaterThan(0);
    expect(compareVersions("3.0.0", "3.0.0")).toBe(0);
    expect(compareVersions("2.9.9", "3.0.0")).toBeLessThan(0);
  });

  it("sorts pre-releases before their release", () => {
    expect(compareVersions("3.1.0-beta.1", "3.1.0")).toBeLessThan(0);
    expect(compareVersions("3.1.0-beta.2", "3.1.0-beta.10")).toBeLessThan(0);
    expect(compareVersions("3.1.0-alpha", "3.1.0-beta")).toBeLessThan(0);
    expect(compareVersions("3.1.0-1", "3.1.0-alpha")).toBeLessThan(0);
  });

  it("ignores build metadata", () => {
    expect(compareVersions("3.1.0+build.5", "3.1.0")).toBe(0);
  });

  it("throws on invalid versions", () => {
    expect(() => compareVersions("3.1", "3.1.0")).toThrow();
  });
});

describe("isNewerRelease", () => {
  it("is true only for a newer release", () => {
    expect(isNewerRelease("desktop-v3.1.0", "3.0.0")).toBe(true);
    expect(isNewerRelease("desktop-v3.0.0", "3.0.0")).toBe(false);
    expect(isNewerRelease("v2.9.0", "3.0.0")).toBe(false);
  });

  it("is false for unusable input", () => {
    expect(isNewerRelease("nightly", "3.0.0")).toBe(false);
    expect(isNewerRelease(null, "3.0.0")).toBe(false);
    expect(isNewerRelease("desktop-v9.0.0", "not-a-version")).toBe(false);
  });
});
