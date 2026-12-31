// Release notes helpers, shared by the release workflow (scripts/release-notes.cjs) and the
// in-app "Check for Updates…" dialog (electron/menu.cjs). No Electron imports: plain Node.

/**
 * The body of the `## <version>` section of a changelog, without its heading, trimmed.
 * Returns null when the version has no section or the section is empty.
 * @param {string} markdown
 * @param {string} version
 * @returns {string | null}
 */
function notesForVersion(markdown, version) {
  const lines = String(markdown).split(/\r?\n/);
  const heading = /^##\s+v?(\S+)\s*$/;
  const start = lines.findIndex((line) => heading.exec(line)?.[1] === version);
  if (start === -1) return null;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (/^##\s/.test(lines[i])) {
      end = i;
      break;
    }
  }
  const body = lines.slice(start + 1, end).join("\n").trim();
  return body || null;
}

/**
 * Markdown release notes as short plain text for a native dialog: headings become lines ending in
 * ":", bullets become "• ", emphasis/code/link markup is dropped, GitHub's "Full Changelog" line
 * is removed. Cut to `maxLines` lines (with "…" when cut). Empty string when nothing is left.
 * @param {unknown} markdown
 * @param {number} [maxLines]
 * @returns {string}
 */
function notesToPlainText(markdown, maxLines = 14) {
  if (typeof markdown !== "string") return "";
  const out = [];
  for (const raw of markdown.split(/\r?\n/)) {
    let line = raw.trim();
    if (!line || /^\*\*Full Changelog\*\*/i.test(line)) continue;
    line = line
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1") // [text](url) → text
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/`([^`]+)`/g, "$1");
    const heading = /^#{1,6}\s+(.*)$/.exec(line);
    if (heading) {
      out.push(`${heading[1]}:`);
      continue;
    }
    const bullet = /^[-*+]\s+(.*)$/.exec(line);
    if (bullet) {
      out.push(`• ${bullet[1]}`);
      continue;
    }
    // Continuation of a wrapped bullet: join it to the line above.
    if (out.length && /^\s+\S/.test(raw) && out[out.length - 1].startsWith("• ")) {
      out[out.length - 1] += ` ${line}`;
      continue;
    }
    out.push(line);
  }
  if (out.length > maxLines) return [...out.slice(0, maxLines), "…"].join("\n");
  return out.join("\n");
}

module.exports = { notesForVersion, notesToPlainText };
