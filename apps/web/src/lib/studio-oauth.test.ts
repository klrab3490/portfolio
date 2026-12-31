import { describe, expect, it } from "vitest";
import { STUDIO_LOOPBACK, isCodeVerifier, loopbackRedirect } from "./studio-oauth";

describe("loopbackRedirect", () => {
  it("forwards only code and state to Studio's fixed loopback address", () => {
    const url = new URL(loopbackRedirect(new URLSearchParams("code=abc123&state=xyz&redirect=https://evil.example")));
    expect(`${url.origin}${url.pathname}`).toBe(STUDIO_LOOPBACK);
    expect(url.searchParams.get("code")).toBe("abc123");
    expect(url.searchParams.get("state")).toBe("xyz");
    expect(url.searchParams.has("redirect")).toBe(false);
  });

  it("passes Supabase's error through", () => {
    const url = new URL(loopbackRedirect(new URLSearchParams("error=access_denied&error_description=User+denied")));
    expect(url.searchParams.get("error")).toBe("User denied");
    expect(url.searchParams.has("code")).toBe(false);
  });

  it("drops malformed codes and reports a missing code", () => {
    const url = new URL(loopbackRedirect(new URLSearchParams("code=<script>")));
    expect(url.searchParams.has("code")).toBe(false);
    expect(url.searchParams.get("error")).toMatch(/authorization code/);
  });
});

describe("isCodeVerifier", () => {
  it("accepts RFC 7636 verifiers only", () => {
    expect(isCodeVerifier("a".repeat(43))).toBe(true);
    expect(isCodeVerifier("a".repeat(42))).toBe(false);
    expect(isCodeVerifier("a".repeat(129))).toBe(false);
    expect(isCodeVerifier(`${"a".repeat(43)} `)).toBe(false);
    expect(isCodeVerifier(42)).toBe(false);
  });
});
