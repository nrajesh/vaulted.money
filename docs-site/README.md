# Docs site

Builds the Vaulted Money docs site from the Markdown in this repository (`README.md`, `documentation/`, `mcp/README.md` and a few others). The words live in those files; this folder only arranges them into a site with a menu, search and an "Edit on GitHub" link on every page.

It is its own package, outside the app's dependencies, like `marketing/`.

## Run it on your computer

```bash
pnpm install
npm ci --prefix docs-site
npm run build --prefix docs-site
npm run preview --prefix docs-site
```

Then open the address it prints (http://localhost:4321). Search only works on a build. While writing, `npm run dev --prefix docs-site` reloads as you type.

`pnpm install` is there for the API reference: `npm run openapi` builds it from the app's route table in `src/api/` (`scripts/write-openapi.mjs`), the same description the desktop app serves at `/api/v1/openapi.json`, so it needs the app's dependencies.

## Header and footer

The header, footer and phone menu mirror the homepage's (`src/pages/HomePage.tsx`, `src/components/SiteFooter.tsx`): the logo and wordmark, Home and Buy links, the "Try it with demo data" button, the three badges and the "Made by" line. The homepage's Buy section is the current place for store links; the build instructions are reserved for developers. Header and footer links live in `src/components/` and `src/data/siteLinks.mjs`; change them together with the homepage.

## Diagrams and link previews

Every diagram and picture has an "Open" button: it opens full screen, where you can zoom (scroll, pinch, + and −), drag to move, and step to the next one with the arrow keys (`src/scripts/viewer.ts`). Hovering or tabbing to a link to another docs page shows a short preview of that page (`src/scripts/preview.ts`). Both are adapted from the Jai Hind Grocery docs site.

## The practice terminal

The "Command line" page opens with a terminal to practise in (`src/components/CliPractice.astro`). It runs the real `cli/vaulted.mjs`: `src/plugins/vaulted-cli.mjs` swaps what the tool imports from Node for browser stand-ins, and `src/data/practiceBooks.mjs` answers its requests with the app's own Local API code on made-up books, in a database that exists only in the page's memory (`src/scripts/cli/memory.mjs`): nothing is saved or sent. That code loads after the page, as a separate file. Every `bash` example in `cli/README.md` that holds only plain `vaulted` commands gets a "Try it" button; mark examples that need pipes, files or variables as `sh`. `scripts/cli-practice.test.mjs` runs those examples. The form's tasks are in `src/scripts/cli/commands.mjs`; grouped by what they are about and in one order (list, find the ID, show one, create, change, delete, then the rest); a new part of the app gets one there, and the test fails while a part of the API has none.

## Add or move a page

Add a row to `scripts/routes.mjs`: the file, its address, its menu group and, if its first heading is long, a shorter `title` or `label`. Don't move or rename the Markdown file itself: the apps link to these files on GitHub.

Internal notes (backlog, store paperwork, App Review notes) stay off the site. They are listed in `EXCLUDED` in the same file.

## What the build checks

`npm run collect` copies the pages into `src/content/docs/` and fixes their links. It stops the build if a page links to a file that doesn't exist. `npm run openapi` writes `public/openapi.json` (the spec as the app serves it, offered as a download) and `src/generated/openapi.json`, a copy with short titles, which [starlight-openapi](https://github.com/HiDeoo/starlight-openapi) turns into the "API reference" pages; `scripts/write-openapi.test.ts` checks it matches what the app serves. The tests in `scripts/*.test.mjs` run with the app's own tests (`pnpm test`), and CircleCI builds the site on every push.

## Publishing on Cloudflare Pages

The site is a separate Cloudflare Pages project, `vaulted-money-docs` (live at [docs.vaulted.money](https://docs.vaulted.money)), connected to this GitHub repository like the `vaulted-money` project that serves the app.

| Setting            | Value                                                                    |
| ------------------ | ------------------------------------------------------------------------ |
| Production branch  | `main`                                                                   |
| Preview branches   | `pre-prod` only                                                          |
| Build command      | `pnpm install --frozen-lockfile && npm ci --prefix docs-site && npm run build --prefix docs-site` |
| Output directory   | `docs-site/dist`                                                         |
| Root directory     | `/` (the build reads the whole repository)                               |
| Environment        | `NODE_VERSION=24`, `ELECTRON_SKIP_BINARY_DOWNLOAD=1` (the site never needs Electron itself) |
| Build watch paths  | `README.md`, `*.md`, `documentation/**`, `mcp/README.md`, `cli/**`, `plugins/**/README.md`, `.github/SECURITY.md`, `src/api/**`, `scripts/write-openapi.mjs`, `docs-site/**` |
| Custom domain      | `docs.vaulted.money`                                                     |

Generated folders (`node_modules/`, `dist/`, `.astro/`, `src/content/docs/`, `src/generated/`, `public/`) are gitignored.
