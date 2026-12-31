import { describe, expect, it } from "vitest";
import { toRawGitHubUrl } from "./images";

describe("toRawGitHubUrl", () => {
  const raw = "https://raw.githubusercontent.com/klrab3490/portfolio/main/docs/shot.png";

  it("converts blob and raw links", () => {
    expect(toRawGitHubUrl("https://github.com/klrab3490/portfolio/blob/main/docs/shot.png")).toBe(raw);
    expect(toRawGitHubUrl("https://github.com/klrab3490/portfolio/raw/main/docs/shot.png")).toBe(raw);
    expect(toRawGitHubUrl(" https://www.github.com/klrab3490/portfolio/blob/main/docs/shot.png?raw=true ")).toBe(raw);
  });

  it("keeps branch names and encoded paths", () => {
    expect(toRawGitHubUrl("https://github.com/o/r/blob/feature/x/My%20Shot.png")).toBe(
      "https://raw.githubusercontent.com/o/r/feature/x/My%20Shot.png"
    );
  });

  it("leaves everything else alone", () => {
    for (const src of [
      raw,
      "https://github.com/klrab3490/portfolio",
      "https://github.com/klrab3490/portfolio/tree/main/docs",
      "https://github.com/user-attachments/assets/abc",
      "https://x.supabase.co/storage/v1/object/public/a.webp",
      "/projects/a.jpg",
      "http://github.com/o/r/blob/main/a.png",
      "not a url",
    ]) {
      expect(toRawGitHubUrl(src)).toBe(src);
    }
  });
});
