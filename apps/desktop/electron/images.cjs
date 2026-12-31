// Downloads a cover image for "Copy to Supabase" (main process: no CORS, so website and GitHub
// images can be read). https only, images only, at most MAX_BYTES. Returns the bytes; the
// renderer shrinks and uploads them like a picked file.

const { ipcMain } = require("electron");

const MAX_BYTES = 10 * 1024 * 1024; // matches MAX_IMAGE_BYTES in src/lib/image.ts
const TIMEOUT_MS = 30_000;

async function fetchImage(rawUrl) {
  let url;
  try {
    url = new URL(String(rawUrl));
  } catch {
    throw new Error("That isn't a valid image URL.");
  }
  if (url.protocol !== "https:") throw new Error("Only https:// images can be copied.");

  let res;
  try {
    res = await fetch(url, {
      headers: { Accept: "image/*", "User-Agent": "Portfolio-Studio" },
      redirect: "follow",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new Error("Couldn't download the image. Check the link and your connection.");
  }
  if (!res.ok) {
    throw new Error(
      res.status === 404
        ? "The image wasn't found (404). For GitHub, the repository must be public."
        : `Downloading the image failed (HTTP ${res.status}).`
    );
  }
  const type = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!type.startsWith("image/")) throw new Error("That link isn't an image.");
  if (Number(res.headers.get("content-length") || 0) > MAX_BYTES) throw new Error("The image is larger than 10 MB.");

  // Read with a running limit, in case content-length was missing or wrong.
  const reader = res.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel();
      throw new Error("The image is larger than 10 MB.");
    }
    chunks.push(value);
  }
  return { type, data: Buffer.concat(chunks) };
}

function registerImageIpc(isTrustedSender) {
  ipcMain.handle("images:fetch", (event, url) => {
    if (!isTrustedSender(event)) throw new Error("Untrusted sender.");
    return fetchImage(url);
  });
}

module.exports = { registerImageIpc, fetchImage };
