import { describe, expect, it } from "vitest";
import { isStorageUrl, normalizeSiteUrl, resolveImageUrl } from "../siteUrl";

describe("normalizeSiteUrl", () => {
  it("keeps just the origin and adds https when missing", () => {
    expect(normalizeSiteUrl("https://rahulab.vercel.app/projects")).toBe("https://rahulab.vercel.app");
    expect(normalizeSiteUrl("rahulab.vercel.app")).toBe("https://rahulab.vercel.app");
    expect(normalizeSiteUrl(" http://localhost:3000/ ")).toBe("http://localhost:3000");
  });

  it("rejects empty and non-web values", () => {
    expect(normalizeSiteUrl("")).toBe("");
    expect(normalizeSiteUrl("ftp://example.com")).toBe("");
    expect(normalizeSiteUrl("not a url")).toBe("");
  });
});

describe("resolveImageUrl", () => {
  const site = "https://rahulab.vercel.app";

  it("uses full URLs as they are", () => {
    const url = "https://x.supabase.co/storage/v1/object/public/project-assets/a.webp";
    expect(resolveImageUrl(url, "")).toEqual({ kind: "url", url });
  });

  it("loads site paths from the website", () => {
    expect(resolveImageUrl("/projects/janitor-bot.jpg", site)).toEqual({
      kind: "url",
      url: "https://rahulab.vercel.app/projects/janitor-bot.jpg",
    });
    expect(resolveImageUrl("/projects/ESP32 CAM + UNO.png", site)).toEqual({
      kind: "url",
      url: "https://rahulab.vercel.app/projects/ESP32%20CAM%20%2B%20UNO.png",
    });
  });

  it("turns GitHub file links into direct image URLs", () => {
    expect(resolveImageUrl("https://github.com/o/r/blob/main/docs/shot.png", "")).toEqual({
      kind: "url",
      url: "https://raw.githubusercontent.com/o/r/main/docs/shot.png",
    });
  });

  it("asks for the website when a site path has nowhere to load from", () => {
    expect(resolveImageUrl("/projects/a.jpg", "")).toEqual({ kind: "needs-site", path: "/projects/a.jpg" });
  });

  it("rejects anything else", () => {
    expect(resolveImageUrl("//evil.example/a.png", site)).toEqual({ kind: "invalid" });
    expect(resolveImageUrl("projects/a.jpg", site)).toEqual({ kind: "invalid" });
    expect(resolveImageUrl("javascript:alert(1)", site)).toEqual({ kind: "invalid" });
  });
});

describe("isStorageUrl", () => {
  it("recognises Supabase Storage files only", () => {
    expect(isStorageUrl("https://abc.supabase.co/storage/v1/object/public/project-assets/projects/a.webp")).toBe(true);
    expect(isStorageUrl("https://abc.supabase.co/rest/v1/projects")).toBe(false);
    expect(isStorageUrl("https://raw.githubusercontent.com/o/r/main/a.png")).toBe(false);
    expect(isStorageUrl("/projects/a.jpg")).toBe(false);
  });
});
