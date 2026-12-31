import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores(["dist/", "release/", "node_modules/"]),
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    // Renderer (React, browser APIs only: no Node in the sandboxed window).
    files: ["src/**/*.{ts,tsx}"],
    extends: [reactHooks.configs.flat.recommended],
    languageOptions: { globals: globals.browser },
  },
  {
    // Electron main process, preload and build scripts (CommonJS on Node).
    files: ["electron/**/*.cjs", "scripts/**/*.cjs"],
    languageOptions: { sourceType: "commonjs", globals: globals.node },
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
  {
    files: ["*.config.{js,mjs,cjs,ts,mts}"],
    languageOptions: { globals: globals.node },
  },
]);
