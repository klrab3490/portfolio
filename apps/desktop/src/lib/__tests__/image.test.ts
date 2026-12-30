import { describe, expect, it } from "vitest";
import { MAX_IMAGE_BYTES, fitWithinWidth, validateImageFile } from "../image";

describe("fitWithinWidth", () => {
  it("scales wide images down to 1600px, keeping the aspect ratio", () => {
    expect(fitWithinWidth(3200, 1800)).toEqual({ width: 1600, height: 900 });
    expect(fitWithinWidth(4000, 3000)).toEqual({ width: 1600, height: 1200 });
  });

  it("rounds the height", () => {
    expect(fitWithinWidth(1601, 1000)).toEqual({ width: 1600, height: 999 });
    expect(fitWithinWidth(3000, 1001)).toEqual({ width: 1600, height: 534 });
  });

  it("never upscales", () => {
    expect(fitWithinWidth(1600, 900)).toEqual({ width: 1600, height: 900 });
    expect(fitWithinWidth(800, 2000)).toEqual({ width: 800, height: 2000 });
  });

  it("keeps at least 1px of height for extreme panoramas", () => {
    expect(fitWithinWidth(100000, 10)).toEqual({ width: 1600, height: 1 });
  });

  it("takes a custom maximum", () => {
    expect(fitWithinWidth(1000, 500, 400)).toEqual({ width: 400, height: 200 });
  });

  it("rejects empty sizes", () => {
    expect(() => fitWithinWidth(0, 100)).toThrow();
    expect(() => fitWithinWidth(100, Number.NaN)).toThrow();
  });
});

describe("validateImageFile", () => {
  it("accepts common image types up to 10 MB", () => {
    expect(validateImageFile({ type: "image/png", size: 1000 })).toBeNull();
    expect(validateImageFile({ type: "image/jpeg", size: MAX_IMAGE_BYTES })).toBeNull();
  });

  it("rejects other types", () => {
    expect(validateImageFile({ type: "image/svg+xml", size: 1000 })).toMatch(/PNG/);
    expect(validateImageFile({ type: "application/pdf", size: 1000 })).toMatch(/PNG/);
    expect(validateImageFile({ type: "", size: 1000 })).toMatch(/PNG/);
  });

  it("rejects files over 10 MB", () => {
    expect(validateImageFile({ type: "image/png", size: MAX_IMAGE_BYTES + 1 })).toMatch(/10 MB/);
  });
});
