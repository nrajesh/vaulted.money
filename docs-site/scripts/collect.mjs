/**
 * Copies the repository's Markdown into Starlight's content folder before
 * every build. The words live in the repository; this step only gives each
 * page a title, an "Edit on GitHub" link and links that work on the site.
 *
 * Link rewriting, in order:
 *   - a link to a published page becomes that page's site address
 *     (`../mcp/README.md#setup` → `/ai-agents/#setup`);
 *   - an image is copied into the site and served from `/repo-files/…`;
 *   - any other repository file or folder becomes a GitHub link;
 *   - a relative link to something that doesn't exist is reported as broken.
 * Links inside code blocks and inline code are left alone.
 *
 * Everything this writes is generated and gitignored. Node built-ins only, so
 * the root test suite can run it without installing the site's packages.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, posix, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { ROUTES, routeFile, routeUrl } from "./routes.mjs";

const GITHUB = "https://github.com/nrajesh/vaulted.money";
const IMAGE = /\.(png|jpe?g|gif|svg|webp|avif)$/i;
/** Targets that are not repository paths: web links, mail, in-page anchors, site paths we wrote. */
const NOT_A_FILE = /^(?:[a-z][a-z0-9+.-]*:|#|\/\/)/i;

/** Splits a link target into the repository path it points at and its "#anchor". */
function resolveTarget(target, fromRepoPath) {
  const hashAt = target.indexOf("#");
  const pathPart = hashAt === -1 ? target : target.slice(0, hashAt);
  const hash = hashAt === -1 ? "" : target.slice(hashAt);
  let decoded = pathPart;
  try {
    decoded = decodeURI(pathPart);
  } catch {
    // Keep the raw text; a bad escape just won't match a file.
  }
  const joined = decoded.startsWith("/")
    ? decoded.slice(1)
    : posix.join(posix.dirname(fromRepoPath), decoded);
  return { repoPath: posix.normalize(joined).replace(/\/$/, ""), hash };
}

/**
 * Rewrites the links in one page. `context` supplies the lookups, so tests can
 * run it without a repository: routeFor(path) → route or null, exists(path),
 * isDirectory(path), copyAsset(path) → site URL.
 */
export function rewriteLinks(markdown, fromRepoPath, context) {
  const broken = [];
  let rewritten = 0;

  const rewrite = (target) => {
    if (!target || NOT_A_FILE.test(target)) return target;
    const { repoPath, hash } = resolveTarget(target, fromRepoPath);
    if (repoPath === "" || repoPath === ".") return target;
    const route = context.routeFor(repoPath);
    let result;
    if (route !== null && route !== undefined) {
      result = routeUrl(route) + hash;
    } else if (!context.exists(repoPath)) {
      broken.push(`${fromRepoPath} → ${target}`);
      return target;
    } else if (IMAGE.test(repoPath)) {
      result = context.copyAsset(repoPath);
    } else {
      const kind = context.isDirectory(repoPath) ? "tree" : "blob";
      result = `${GITHUB}/${kind}/main/${repoPath}${hash}`;
    }
    rewritten += 1;
    return result;
  };

  const rewriteProse = (text) =>
    text
      // Markdown links and images: [text](target "title")
      .replace(/(\]\()(<?)([^)\s>]+)(>?)/g, (_, open, lt, target, gt) => open + lt + rewrite(target) + gt)
      // Reference definitions: [name]: target
      .replace(/^(\s{0,3}\[[^\]]+\]:\s*)(\S+)/, (_, lead, target) => lead + rewrite(target))
      // HTML attributes
      .replace(/\b(href|src|srcset)="([^"]+)"/g, (_, attribute, target) => `${attribute}="${rewrite(target)}"`);

  // Leave inline code (`…`) alone: rewrite only the text between code spans.
  const rewriteLine = (line) =>
    line
      .split(/(`+[^`]*`+)/)
      .map((part, index) => (index % 2 === 1 ? part : rewriteProse(part)))
      .join("");

  let fence = null;
  const lines = markdown.split("\n").map((line) => {
    const opener = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (fence) {
      if (opener && opener[1][0] === fence[0] && opener[1].length >= fence.length) fence = null;
      return line;
    }
    if (opener) {
      fence = opener[1];
      return line;
    }
    return rewriteLine(line);
  });

  return { text: lines.join("\n"), broken, rewritten };
}

/** Takes the page title from the first "# " heading (outside code) and removes that heading. */
export function takeTitle(markdown) {
  const lines = markdown.split("\n");
  let fence = false;
  for (let index = 0; index < lines.length; index += 1) {
    if (/^\s{0,3}(`{3,}|~{3,})/.test(lines[index])) fence = !fence;
    if (fence) continue;
    const heading = lines[index].match(/^#\s+(.+?)\s*#*\s*$/);
    if (heading) {
      lines.splice(index, 1);
      return { title: heading[1], body: lines.join("\n") };
    }
  }
  return { title: null, body: markdown };
}

/** Writes every routed page into `contentDir` and copies the images they use into `publicDir`. */
export function collect({ root, contentDir, publicDir }) {
  const routeByPath = new Map(ROUTES.map((entry) => [entry.repoPath, entry.route]));
  const assetsDir = join(publicDir, "repo-files");
  rmSync(contentDir, { recursive: true, force: true });
  rmSync(assetsDir, { recursive: true, force: true });
  mkdirSync(contentDir, { recursive: true });

  const context = {
    routeFor: (repoPath) => (routeByPath.has(repoPath) ? routeByPath.get(repoPath) : null),
    exists: (repoPath) => existsSync(join(root, repoPath)),
    isDirectory: (repoPath) => statSync(join(root, repoPath)).isDirectory(),
    copyAsset: (repoPath) => {
      const target = join(assetsDir, repoPath);
      mkdirSync(dirname(target), { recursive: true });
      copyFileSync(join(root, repoPath), target);
      return `/repo-files/${repoPath}`;
    },
  };

  const broken = [];
  let rewrittenLinks = 0;
  for (const entry of ROUTES) {
    let source = readFileSync(join(root, entry.repoPath), "utf8");
    source = source.replace(/^---\n[\s\S]*?\n---\n/, ""); // a source file's own front matter
    // The README opens with a centred HTML heading rather than "# ".
    source = source.replace(/^<h1[^>]*>[\s\S]*?<\/h1>\s*$/m, "");
    const { title: heading, body } = takeTitle(source);
    const title = entry.title ?? heading ?? entry.repoPath;
    const result = rewriteLinks(body, entry.repoPath, context);
    broken.push(...result.broken);
    rewrittenLinks += result.rewritten;
    const frontMatter = [
      "---",
      `title: ${JSON.stringify(title)}`,
      `editUrl: ${JSON.stringify(`${GITHUB}/edit/main/${entry.repoPath}`)}`,
      "---",
      "",
    ].join("\n");
    writeFileSync(join(contentDir, routeFile(entry.route)), `${frontMatter}\n${result.text.trimStart()}`);
  }
  return { pages: ROUTES.length, rewrittenLinks, broken };
}

/** Logo and favicon come from the app's own assets, so the site never keeps a second copy. */
function copyBrand({ root, siteDir }) {
  const generated = join(siteDir, "src/generated");
  mkdirSync(generated, { recursive: true });
  copyFileSync(join(root, "src/assets/logo-mark-light.svg"), join(generated, "logo-light.svg"));
  copyFileSync(join(root, "src/assets/logo-mark-dark.svg"), join(generated, "logo-dark.svg"));
  mkdirSync(join(siteDir, "public"), { recursive: true });
  copyFileSync(join(root, "public/favicon.ico"), join(siteDir, "public/favicon.ico"));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const siteDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const root = resolve(siteDir, "..");
  copyBrand({ root, siteDir });
  const result = collect({
    root,
    contentDir: join(siteDir, "src/content/docs"),
    publicDir: join(siteDir, "public"),
  });
  console.log(`collect: ${result.pages} pages, ${result.rewrittenLinks} links rewritten`);
  if (result.broken.length) {
    console.error(`collect: ${result.broken.length} broken links:\n  ${result.broken.join("\n  ")}`);
    process.exit(1);
  }
}
