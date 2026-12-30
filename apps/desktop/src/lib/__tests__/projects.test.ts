import { describe, expect, it } from "vitest";
import { slugify } from "../projects";

describe("slugify", () => {
  it("lower-cases and joins words with dashes", () => {
    expect(slugify("Portfolio Studio")).toBe("portfolio-studio");
  });

  it("collapses runs of other characters and trims dashes", () => {
    expect(slugify("  --Hello,   World!!--  ")).toBe("hello-world");
    expect(slugify("Next.js + Supabase")).toBe("next-js-supabase");
  });

  it("drops non-ASCII characters", () => {
    expect(slugify("Café Menü")).toBe("caf-men");
  });

  it("returns an empty string when nothing is left", () => {
    expect(slugify("   ")).toBe("");
    expect(slugify("!!!")).toBe("");
  });
});
