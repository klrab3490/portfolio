// Cover images are shrunk in the renderer before upload: at most 1600px wide, WebP.

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_IMAGE_WIDTH = 1600;
export const WEBP_QUALITY = 0.82;

/** Formats Chromium can decode with createImageBitmap. SVG is left out (it can't be). */
export const ACCEPTED_IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/bmp",
] as const;

/** Returns an error message for a file that can't be used as a cover, or null if it's fine. */
export function validateImageFile(file: { type: string; size: number }): string | null {
  if (!(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return "Choose a PNG, JPEG, WebP, GIF, AVIF or BMP image.";
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return "That image is larger than 10 MB. Choose a smaller one.";
  }
  return null;
}

/** Size to scale an image to: never wider than `maxWidth`, aspect ratio kept, never upscaled. */
export function fitWithinWidth(
  width: number,
  height: number,
  maxWidth = MAX_IMAGE_WIDTH,
): { width: number; height: number } {
  if (!(width > 0) || !(height > 0)) throw new Error("Invalid image size.");
  if (width <= maxWidth) return { width, height };
  return { width: maxWidth, height: Math.max(1, Math.round((height * maxWidth) / width)) };
}

/** Decodes `file`, scales it to fit MAX_IMAGE_WIDTH and re-encodes it as WebP. */
export async function shrinkToWebp(file: Blob): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("This image couldn't be read. Try another file.");
  }
  try {
    const { width, height } = fitWithinWidth(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Couldn't prepare the image.");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", WEBP_QUALITY),
    );
    if (!blob || blob.type !== "image/webp") throw new Error("Couldn't convert the image to WebP.");
    return blob;
  } finally {
    bitmap.close();
  }
}
