/**
 * Tests for the docs site's collect step (run by the root `pnpm test`).
 *
 * The site publishes the repository's own Markdown, so these tests guard the
 * two ways it can go wrong: a page in the menu whose file is gone, and a link
 * that worked on GitHub but points nowhere on the site.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { EXCLUDED, ROUTES, routeUrl } from "./routes.mjs";
import { collect, rewriteLinks } from "./collect.mjs";

const root = resolve(__dirname, "../..");
const tracked = new Set(
  execFileSync("git", ["ls-files"], { cwd: root, encoding: "utf8" })
    .split("\n")
    .filter(Boolean),
);

describe("routes", () => {
  it("every route points at a tracked file", () => {
    for (const { repoPath } of ROUTES) {
      expect(tracked.has(repoPath), repoPath).toBe(true);
    }
  });

  it("no route is also excluded, and no two routes share a URL", () => {
    const paths = ROUTES.map((r) => r.repoPath);
    for (const excluded of EXCLUDED) expect(paths).not.toContain(excluded);
    const urls = ROUTES.map((r) => routeUrl(r.route));
    expect(new Set(urls).size).toBe(urls.length);
  });
});

describe("collect", () => {
  let work;
  let result;

  beforeAll(() => {
    work = mkdtempSync(join(tmpdir(), "vm-docs-"));
    result = collect({
      root,
      contentDir: join(work, "content"),
      publicDir: join(work, "public"),
    });
  });

  afterAll(() => rmSync(work, { recursive: true, force: true }));

  it("writes one page per route and nothing for excluded files", () => {
    const written = readdirSync(join(work, "content"));
    expect(written.length).toBe(ROUTES.length);
    expect(result.pages).toBe(ROUTES.length);
  });

  it("leaves no relative link that resolves to nothing", () => {
    expect(result.broken).toEqual([]);
  });

  it("every site link in the output points at a published page or file", () => {
    const urls = new Set(ROUTES.map((r) => routeUrl(r.route)));
    for (const file of readdirSync(join(work, "content"))) {
      const text = readFileSync(join(work, "content", file), "utf8");
      for (const [, target] of text.matchAll(/\]\((\/[^)\s#]*)/g)) {
        const ok = urls.has(target) || target.startsWith("/repo-files/");
        expect(ok, `${file} links ${target}`).toBe(true);
      }
    }
  });

  it("gives every page a title and an edit link to its source file", () => {
    const page = readFileSync(join(work, "content", "user-guide.md"), "utf8");
    expect(page).toMatch(/^---\ntitle: "User Guide"\n/);
    expect(page).toContain(
      'editUrl: "https://github.com/nrajesh/vaulted.money/edit/main/documentation/USER_GUIDE.md"',
    );
  });
});

describe("rewriteLinks", () => {
  const context = {
    routeFor: (path) => (path === "documentation/API.md" ? "api" : null),
    exists: (path) => path === "mcp/server.mjs" || path === "documentation/readme/hero.png",
    isDirectory: () => false,
    copyAsset: (path) => `/repo-files/${path}`,
  };

  it("turns a link to a published page into its site address, keeping the anchor", () => {
    const { text } = rewriteLinks("See [API](API.md#auth).", "documentation/X.md", context);
    expect(text).toBe("See [API](/api/#auth).");
  });

  it("turns an unpublished repo file into a GitHub link", () => {
    const { text } = rewriteLinks("[server](../mcp/server.mjs)", "documentation/X.md", context);
    expect(text).toBe(
      "[server](https://github.com/nrajesh/vaulted.money/blob/main/mcp/server.mjs)",
    );
  });

  it("copies images and rewrites HTML src and srcset", () => {
    const html = '<source srcset="documentation/readme/hero.png"><img src="documentation/readme/hero.png">';
    const { text } = rewriteLinks(html, "README.md", context);
    expect(text).toBe(
      '<source srcset="/repo-files/documentation/readme/hero.png"><img src="/repo-files/documentation/readme/hero.png">',
    );
  });

  it("leaves links inside code untouched", () => {
    const markdown = "```md\n[a](API.md)\n```\nand `[b](API.md)`";
    expect(rewriteLinks(markdown, "documentation/X.md", context).text).toBe(markdown);
  });

  it("reports a relative link to a missing file as broken", () => {
    const { broken } = rewriteLinks("[gone](NOPE.md)", "documentation/X.md", context);
    expect(broken).toEqual(["documentation/X.md → NOPE.md"]);
  });
});
