import { describe, expect, it } from "vitest";
import { ALL, filterProjects, isOptimizableImage, projectCategories } from "./filter-projects";

const p = (title: string, category: string, tech: string[] = [], tagline = "", description = "") => ({
  title,
  category,
  tech_stack: tech,
  tagline,
  description,
});

const projects = [
  p("Market Pulse", "AI", ["FastAPI", "Gemini"]),
  p("Unify Ops", "Desktop", ["TypeScript", "MCP"], "Odoo finance operations"),
  p("Spice Hub", "Web", ["Next.js", "Prisma"]),
];

describe("projectCategories", () => {
  it("puts All first and keeps first-seen order", () => {
    expect(projectCategories(projects)).toEqual([ALL, "AI", "Desktop", "Web"]);
  });
});

describe("filterProjects", () => {
  it("filters by category", () => {
    expect(filterProjects(projects, "Web", "").map((x) => x.title)).toEqual(["Spice Hub"]);
  });
  it("searches title, tagline and tech, case-insensitively", () => {
    expect(filterProjects(projects, ALL, "gemini").map((x) => x.title)).toEqual(["Market Pulse"]);
    expect(filterProjects(projects, ALL, "  ODOO ").map((x) => x.title)).toEqual(["Unify Ops"]);
  });
  it("combines category and search", () => {
    expect(filterProjects(projects, "AI", "prisma")).toEqual([]);
  });
});

describe("isOptimizableImage", () => {
  it("allows local and Supabase images only", () => {
    expect(isOptimizableImage("/projects/x.jpg")).toBe(true);
    expect(isOptimizableImage("https://abc.supabase.co/storage/v1/x.png")).toBe(true);
    expect(isOptimizableImage("https://example.com/x.png")).toBe(false);
    expect(isOptimizableImage("not a url")).toBe(false);
    expect(isOptimizableImage("/projects/ESP32 CAM + Arduino UNO.png")).toBe(false);
  });
});
