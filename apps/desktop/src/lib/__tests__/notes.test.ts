import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { notesForVersion, notesToPlainText } from "../../../electron/notes.cjs";
import pkg from "../../../package.json";

const changelog = `# Changelog

## 1.2.0

### New

- Thing one

## 1.1.0

- Older thing
`;

describe("notesForVersion", () => {
  it("returns only that version's section", () => {
    expect(notesForVersion(changelog, "1.2.0")).toBe("### New\n\n- Thing one");
    expect(notesForVersion(changelog, "1.1.0")).toBe("- Older thing");
  });

  it("returns null for a missing or empty section", () => {
    expect(notesForVersion(changelog, "9.9.9")).toBeNull();
    expect(notesForVersion("## 1.0.0\n\n## 0.9.0\n- x", "1.0.0")).toBeNull();
  });

  it("does not match a version that is only a prefix", () => {
    expect(notesForVersion("## 1.2.10\n- x", "1.2.1")).toBeNull();
  });

  it("has notes for the current app version", () => {
    const real = readFileSync(join(__dirname, "../../../CHANGELOG.md"), "utf8");
    expect(notesForVersion(real, pkg.version)).toBeTruthy();
  });
});

describe("notesToPlainText", () => {
  it("turns markdown into dialog text", () => {
    const md = [
      "### New",
      "",
      "- **Copy to Supabase**: copies `covers` from [GitHub](https://github.com)",
      "  in one click.",
      "",
      "**Full Changelog**: https://github.com/a/b/compare/x...y",
    ].join("\n");
    expect(notesToPlainText(md)).toBe("New:\n• Copy to Supabase: copies covers from GitHub in one click.");
  });

  it("cuts long notes and ignores non-strings", () => {
    const md = Array.from({ length: 20 }, (_, i) => `- item ${i}`).join("\n");
    const text = notesToPlainText(md, 3);
    expect(text.split("\n")).toEqual(["• item 0", "• item 1", "• item 2", "…"]);
    expect(notesToPlainText(null)).toBe("");
  });
});
