# Docs site

Builds the Vaulted Money docs site from the Markdown in this repository (`README.md`, `documentation/`, `mcp/README.md` and a few others). The words live in those files; this folder only arranges them into a site with a menu, search and an "Edit on GitHub" link on every page.

It is its own package, outside the app's dependencies, like `marketing/`.

## Run it on your computer

```bash
npm ci --prefix docs-site
npm run build --prefix docs-site
npm run preview --prefix docs-site
```

Then open the address it prints (http://localhost:4321). Search only works on a build. While writing, `npm run dev --prefix docs-site` reloads as you type.

## Add or move a page

Add a row to `scripts/routes.mjs`: the file, its address, its menu group and, if its first heading is long, a shorter `title` or `label`. Don't move or rename the Markdown file itself: the apps link to these files on GitHub.

Internal notes (backlog, store paperwork, App Review notes) stay off the site. They are listed in `EXCLUDED` in the same file.

## What the build checks

`npm run collect` copies the pages into `src/content/docs/` and fixes their links. It stops the build if a page links to a file that doesn't exist. The tests in `scripts/*.test.mjs` run with the app's own tests (`pnpm test`), and CircleCI builds the site on every push.

## Publishing on Cloudflare Pages

The site is a separate Cloudflare Pages project, connected to this GitHub repository like the `vaulted-money` project that serves the app.

| Setting            | Value                                                                    |
| ------------------ | ------------------------------------------------------------------------ |
| Production branch  | `main`                                                                   |
| Build command      | `npm ci --prefix docs-site && npm run build --prefix docs-site`          |
| Output directory   | `docs-site/dist`                                                         |
| Root directory     | `/` (the build reads the whole repository)                               |
| Environment        | `NODE_VERSION=24`                                                        |
| Build watch paths  | `README.md`, `*.md`, `documentation/**`, `mcp/README.md`, `plugins/**/README.md`, `.github/SECURITY.md`, `docs-site/**` |
| Custom domain      | `docs.vaulted.money`                                                     |

Generated folders (`node_modules/`, `dist/`, `.astro/`, `src/content/docs/`, `src/generated/`, `public/`) are gitignored.
