import { createServer, defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import fs from "fs";
import path from "path";
// @ts-expect-error -- plain .mjs script without type declarations
import { buildContentSecurityPolicy } from "./scripts/contentSecurityPolicy.mjs";
// @ts-expect-error -- plain .mjs script without type declarations
import { buildJourney } from "./scripts/build-journey.mjs";
// @ts-expect-error -- plain .mjs script without type declarations
import { routePreloadsPlugin } from "./scripts/routePreloads.mjs";
// @ts-expect-error -- plain .mjs script without type declarations
import { translationBundlesPlugin } from "./scripts/translationBundles.mjs";
// @ts-expect-error -- plain .mjs script without type declarations
import { ocrAssetsPlugin } from "./scripts/ocrAssets.mjs";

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

/**
 * The version in package.json, read from the file. `npm_package_version` is
 * only set when a package script starts Vite, so a server started any other
 * way showed "vdev" in Settings > About and the backups carried "undefined".
 */
const APP_VERSION: string = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "package.json"), "utf8"),
).version;

export default defineConfig(() => ({
  define: {
    __APP_VERSION__: JSON.stringify(APP_VERSION),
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
    translationBundlesPlugin(),
    // The pages people land on most; every other page still loads normally.
    routePreloadsPlugin({
      routes: {
        "/": ["src/pages/HomePage.tsx"],
        "/ledgers": ["src/pages/LedgerEntryPage.tsx"],
        "/dashboard": ["src/components/AppShell.tsx", "src/pages/Index.tsx"],
        "/transactions": [
          "src/components/AppShell.tsx",
          "src/pages/Transactions.tsx",
        ],
      },
      images: { "/": "src/assets/product-film-poster.webp" },
    }),
    // Bill scanning's offline OCR engine and language data (spec 036).
    ocrAssetsPlugin(),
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
      // The site is script-rendered, so `/privacy` is an empty shell to a
      // reader that runs no scripts (an App Review crawler, a search engine).
      // Write the policy as plain HTML to `privacy.html`, which the host
      // serves at `/privacy`; the app replaces it as soon as it starts.
      // Website only: the apps open the policy inside the app.
      name: "static-privacy-page",
      apply: (_config, env) => env.command === "build" && env.mode !== "app",
      async closeBundle() {
        const indexPath = path.resolve(__dirname, "dist", "index.html");
        if (!fs.existsSync(indexPath)) return;
        // Load the TypeScript generator through a throwaway Vite server, so
        // the config does not have to import app source.
        const loader = await createServer({
          configFile: false,
          root: __dirname,
          appType: "custom",
          logLevel: "silent",
          server: { middlewareMode: true, hmr: false },
        });
        try {
          const { buildStaticPrivacyPage } = await loader.ssrLoadModule(
            "/src/data/staticPrivacyPolicyHtml.ts",
          );
          fs.writeFileSync(
            path.resolve(__dirname, "dist", "privacy.html"),
            buildStaticPrivacyPage(fs.readFileSync(indexPath, "utf8")),
          );
          // The Terms of use get the same treatment, served at `/terms`.
          const { buildStaticTermsPage } = await loader.ssrLoadModule(
            "/src/data/staticTermsHtml.ts",
          );
          fs.writeFileSync(
            path.resolve(__dirname, "dist", "terms.html"),
            buildStaticTermsPage(fs.readFileSync(indexPath, "utf8")),
          );
        } finally {
          await loader.close();
        }
      },
    },
    {
      // The journey film at `/journey/`, built from `marketing/journey/`.
      // Website only: the apps never link to it.
      name: "journey-film",
      apply: (_config, env) => env.command === "build" && env.mode !== "app",
      closeBundle() {
        buildJourney(path.resolve(__dirname, "dist"));
      },
    },
    {
      name: "html-csp",
      apply: "build",
      transformIndexHtml(html) {
        const policy = buildContentSecurityPolicy({
          vercelPreview: process.env.VERCEL_ENV === "preview",
        });

        return html.replace(
          "<head>",
          `<head>
    <meta http-equiv="Content-Security-Policy" content="${policy}">`,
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
