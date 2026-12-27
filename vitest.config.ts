import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react-swc";
import path from "path";
// @ts-expect-error -- plain .mjs script without type declarations
import { translationBundlesPlugin } from "./scripts/translationBundles.mjs";

export default defineConfig({
  plugins: [react(), translationBundlesPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: "./src/tests/setup.ts",
  },
});
