#!/usr/bin/env node
// Prints the CHANGELOG.md section for a version, for the GitHub release body.
// Usage: node scripts/release-notes.cjs <version>   (exits 1 when the version has no notes)
const fs = require("node:fs");
const path = require("node:path");
const { notesForVersion } = require("../electron/notes.cjs");

const version = process.argv[2];
if (!version) {
  console.error("Usage: release-notes.cjs <version>");
  process.exit(2);
}
const changelog = fs.readFileSync(path.join(__dirname, "..", "CHANGELOG.md"), "utf8");
const notes = notesForVersion(changelog, version);
if (!notes) {
  console.error(`CHANGELOG.md has no "## ${version}" section. Add release notes before tagging.`);
  process.exit(1);
}
process.stdout.write(notes + "\n");
