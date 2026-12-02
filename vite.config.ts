import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import fs from "fs";
import path from "path";

/**
 * Website-only files in `public/` (share image, large logos for other sites,
 * search-engine files, hosting redirects). The app build (`--mode app`, used
 * for iOS, Android and the desktop app) leaves them out.
 */
const WEB_ONLY_PUBLIC_FILES = [
  "og-image.png",
  "logo.png",
  "logo-light.png",
  "logo-dark.png",
  "logo-square-light.png",
  "logo-square-dark.png",
  "favicon.ico",
  "llms.txt",
  "robots.txt",
  "sitemap.xml",
  "_redirects",
  "_headers",
  ".well-known",
  ".DS_Store",
];

export default defineConfig(() => ({
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version),
  },
  server: {
    host: "::",
    port: 8081,
  },
  preview: {
    port: 62153,
  },
  base: "./",
  plugins: [
    react(),
    {
      name: "app-build-drop-web-only-files",
      apply: (_config, env) => env.command === "build" && env.mode === "app",
      closeBundle() {
        for (const file of WEB_ONLY_PUBLIC_FILES) {
          fs.rmSync(path.resolve(__dirname, "dist", file), {
            force: true,
            recursive: true,
          });
        }
      },
    },
    {
      name: "html-csp",
      apply: "build",
      transformIndexHtml(html) {
        // connect-src uses https: wildcard because users configure arbitrary
        // BYOK AI endpoints — a hardcoded allowlist would break custom providers.
        // script/style/font/frame remain tightly scoped.
        const connectSrc = [
          "'self'",
          "https:",
          "http://localhost:*",
          "http://127.0.0.1:*",
        ].join(" ");

        return html.replace(
          "<head>",
          `<head>
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src ${connectSrc}; frame-src 'self'; font-src 'self' data:;">`,
        );
      },
    },
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    // Library code is split along the app's lazy routes by the bundler. A
    // single forced "vendor" chunk made every first visit download all of it,
    // including the PDF export and the homepage animations.
    chunkSizeWarningLimit: 600,
  },
}));
