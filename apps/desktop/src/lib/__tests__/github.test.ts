import { describe, expect, it } from "vitest";
import {
  buildProjectFromRepo,
  findExistingProject,
  guessCategory,
  parseRepoInput,
  titleFromName,
  type GitHubRepo,
} from "../github";
import type { ProjectRow } from "../projects";

function repo(overrides: Partial<GitHubRepo> = {}): GitHubRepo {
  return {
    id: 1,
    name: "my-cool_app",
    full_name: "klrab3490/my-cool_app",
    owner: { login: "klrab3490" },
    html_url: "https://github.com/klrab3490/my-cool_app",
    description: "A cool app.",
    homepage: null,
    private: false,
    fork: false,
    archived: false,
    topics: [],
    created_at: "2023-05-01T00:00:00Z",
    pushed_at: "2024-01-01T00:00:00Z",
    ...overrides,
  };
}

function project(overrides: Partial<ProjectRow> = {}): ProjectRow {
  return {
    id: "p1",
    slug: "other",
    title: "Other",
    tagline: "",
    description: "",
    category: "Web",
    tech_stack: [],
    image_url: null,
    image_path: null,
    github_url: null,
    live_url: null,
    featured: false,
    sort_order: 1,
    is_published: true,
    year: "2024",
    ...overrides,
  };
}

describe("guessCategory", () => {
  it("uses topics first", () => {
    expect(guessCategory(repo({ topics: ["flutter"] }), [])).toBe("Mobile");
    expect(guessCategory(repo({ topics: ["esp32"] }), [])).toBe("Hardware");
    expect(guessCategory(repo({ topics: ["llm"] }), ["TypeScript"])).toBe("AI");
    expect(guessCategory(repo({ topics: ["electron"] }), [])).toBe("Desktop");
    expect(guessCategory(repo({ topics: ["cli"] }), [])).toBe("Tooling");
  });

  it("follows the category order when several match", () => {
    expect(guessCategory(repo({ topics: ["cli", "android"] }), [])).toBe("Mobile");
  });

  it("falls back on languages", () => {
    expect(guessCategory(repo(), ["Kotlin"])).toBe("Mobile");
    expect(guessCategory(repo(), ["Dart"])).toBe("Mobile");
    expect(guessCategory(repo(), ["C++", "C"])).toBe("Hardware");
  });

  it("defaults to Web", () => {
    expect(guessCategory(repo(), ["TypeScript", "CSS"])).toBe("Web");
    expect(guessCategory(repo({ topics: undefined }), [])).toBe("Web");
  });
});

describe("titleFromName", () => {
  it("turns repo names into titles", () => {
    expect(titleFromName("my-cool_app")).toBe("My Cool App");
    expect(titleFromName("portfolioStudio")).toBe("Portfolio Studio");
    expect(titleFromName("next.js--site")).toBe("Next Js Site");
  });
});

describe("buildProjectFromRepo", () => {
  it("maps a public repo to a draft project", () => {
    const row = buildProjectFromRepo(
      repo({ homepage: "https://cool.example.com", topics: ["electron"] }),
      ["TypeScript", "CSS"],
      [project({ sort_order: 4 }), project({ id: "p2", sort_order: 7 })],
    );
    expect(row).toEqual({
      slug: "my-cool-app",
      title: "My Cool App",
      tagline: "A cool app.",
      description: "A cool app.",
      category: "Desktop",
      tech_stack: ["TypeScript", "CSS"],
      image_url: null,
      image_path: null,
      github_url: "https://github.com/klrab3490/my-cool_app",
      live_url: "https://cool.example.com",
      featured: false,
      sort_order: 8,
      is_published: false,
      year: "2023",
    });
  });

  it("leaves out the GitHub link of a private repo", () => {
    expect(buildProjectFromRepo(repo({ private: true }), [], []).github_url).toBeNull();
  });

  it("ignores a homepage that isn't an http(s) URL", () => {
    expect(buildProjectFromRepo(repo({ homepage: "cool.example.com" }), [], []).live_url).toBeNull();
    expect(buildProjectFromRepo(repo({ homepage: "  " }), [], []).live_url).toBeNull();
  });

  it("shortens long descriptions for the tagline", () => {
    const description = "x".repeat(200);
    const row = buildProjectFromRepo(repo({ description }), [], []);
    expect(row.description).toBe(description);
    expect(row.tagline).toHaveLength(118);
    expect(row.tagline.endsWith("…")).toBe(true);
  });

  it("handles a missing description and an unsluggable name", () => {
    const row = buildProjectFromRepo(repo({ name: "___", description: null, id: 99 }), [], []);
    expect(row.slug).toBe("repo-99");
    expect(row.tagline).toBe("");
    expect(row.sort_order).toBe(1);
  });
});

describe("findExistingProject", () => {
  it("matches by GitHub URL (any case) or by slug", () => {
    const byUrl = project({ github_url: "https://GitHub.com/klrab3490/My-Cool_App" });
    expect(findExistingProject(repo(), [byUrl])).toBe(byUrl);
    const bySlug = project({ slug: "my-cool-app" });
    expect(findExistingProject(repo(), [bySlug])).toBe(bySlug);
    expect(findExistingProject(repo(), [project()])).toBeUndefined();
  });
});

describe("parseRepoInput", () => {
  it("accepts URLs, SSH remotes and owner/name", () => {
    expect(parseRepoInput("https://github.com/klrab3490/portfolio")).toBe("klrab3490/portfolio");
    expect(parseRepoInput("github.com/klrab3490/portfolio.git")).toBe("klrab3490/portfolio");
    expect(parseRepoInput("https://github.com/klrab3490/portfolio/tree/main")).toBe("klrab3490/portfolio");
    expect(parseRepoInput("git@github.com:klrab3490/portfolio.git")).toBe("klrab3490/portfolio");
    expect(parseRepoInput("  klrab3490/portfolio ")).toBe("klrab3490/portfolio");
  });

  it("rejects anything else", () => {
    expect(parseRepoInput("https://gitlab.com/a/b")).toBeNull();
    expect(parseRepoInput("portfolio")).toBeNull();
  });
});
