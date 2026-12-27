// @ts-check
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import starlightOpenAPI, { createOpenAPISidebarGroup } from "starlight-openapi";
import remarkMermaid from "./src/plugins/remark-mermaid.mjs";
import vaultedCli from "./src/plugins/vaulted-cli.mjs";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { GROUPS, ROUTES, routeUrl } from "./scripts/routes.mjs";
import { takeTitle } from "./scripts/collect.mjs";

// The menu comes from scripts/routes.mjs, the one list of published pages.
// A page without a short label is listed by its title (its first heading).
const repoRoot = fileURLToPath(new URL("..", import.meta.url));
const menuLabel = (entry) =>
  entry.label ??
  entry.title ??
  takeTitle(readFileSync(`${repoRoot}${entry.repoPath}`, "utf8")).title ??
  entry.repoPath;

// The API reference is generated from the app's route table (see
// scripts/write-openapi.mjs) and listed, collapsed, at the end of "Automate it".
const apiReferenceGroup = createOpenAPISidebarGroup();

const sidebar = GROUPS.map((group) => ({
  label: group.label,
  items: [
    ...ROUTES.filter((entry) => entry.group === group.id).map((entry) => ({
      label: menuLabel(entry),
      link: routeUrl(entry.route),
    })),
    ...(group.id === "automate" ? [apiReferenceGroup] : []),
  ],
}));

export default defineConfig({
  site: "https://docs.vaulted.money",
  markdown: { remarkPlugins: [remarkMermaid] },
  vite: {
    // The practice terminal on the "Command line" page runs the real cli/vaulted.mjs.
    plugins: [vaultedCli()],
    server: { fs: { allow: [".."] } },
    // The diagram library is one large chunk, loaded only on pages with a diagram.
    build: { chunkSizeWarningLimit: 3000 },
    // An inline (empty) PostCSS config stops Vite searching up the folders and
    // loading the app's postcss.config.js, whose Tailwind plugin the docs
    // build does not install.
    css: { postcss: {} },
  },
  integrations: [
    starlight({
      title: "Vaulted Money docs",
      description: "A private, local-first money tracker: how to install it, use it, script it and build it.",
      logo: { light: "./src/generated/logo-light.svg", dark: "./src/generated/logo-dark.svg" },
      favicon: "/favicon.ico",
      social: [{ icon: "github", label: "Vaulted Money on GitHub", href: "https://github.com/nrajesh/vaulted.money" }],
      editLink: { baseUrl: "https://github.com/nrajesh/vaulted.money/edit/main/" },
      lastUpdated: false,
      customCss: ["./src/styles/brand.css", "./src/styles/viewer.css"],
      // The header, footer and phone menu mirror the homepage's (src/pages/HomePage.tsx, src/components/SiteFooter.tsx).
      components: {
        MarkdownContent: "./src/components/MarkdownContent.astro",
        SiteTitle: "./src/components/SiteTitle.astro",
        Header: "./src/components/Header.astro",
        Footer: "./src/components/Footer.astro",
        MobileMenuFooter: "./src/components/MobileMenuFooter.astro",
      },
      sidebar,
      plugins: [
        starlightOpenAPI([
          {
            base: "api-reference",
            schema: "./src/generated/openapi.json",
            sidebar: { label: "API reference", collapsed: true, group: apiReferenceGroup },
          },
        ]),
      ],
    }),
  ],
});
