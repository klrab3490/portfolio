import { defineConfig } from "vitest/config";

// Unit tests live next to the code (here and in packages/shared); e2e/ belongs to Playwright.
export default defineConfig({
  test: { include: ["src/**/*.test.ts", "../../packages/shared/src/**/*.test.ts"] },
});
