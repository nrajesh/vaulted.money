/**
 * Lets the practice terminal bundle, for the browser, the real cli/vaulted.mjs
 * and the app's real Local API (src/api):
 *
 * - what the tool imports from Node (and the connection lookup in
 *   mcp/server.mjs) comes from src/scripts/cli/node-stand-ins.mjs;
 * - in the app's own code, everything that would store something, go online or
 *   touch this page is pointed at src/scripts/cli/memory.mjs instead, so the
 *   practice keeps nothing and sends nothing.
 *
 * Other files are untouched.
 */
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const standIns = resolve(here, "../scripts/cli/node-stand-ins.mjs");
const appSource = `${resolve(here, "../../../src").replaceAll("\\", "/")}/`;
const TRANSLATIONS = "virtual:translations/";

const isTool = (id) => /\/cli\/vaulted\.mjs(\?|$)/.test((id ?? "").replaceAll("\\", "/"));
const isApp = (id) => (id ?? "").replaceAll("\\", "/").startsWith(appSource);

/** Browser features the app uses, and what the practice gives it instead. */
const REPLACED = [
  [/(?<![.\w$])(?:window\.|globalThis\.)?(localStorage|sessionStorage|indexedDB)\b(?!\s*:)/g, "globalThis.vaultedPractice.$1"],
  [/(?<![.\w$])(?:window\.|globalThis\.)?fetch\(/g, "globalThis.vaultedPractice.fetch("],
  [/(?<![.\w$])document\.documentElement\.lang\b/g, "globalThis.vaultedPractice.lang"],
];

export default function vaultedCli() {
  return {
    name: "vaulted-cli-in-the-browser",
    enforce: "pre",
    resolveId(source, importer) {
      if (isTool(importer)) return standIns;
      if (source.startsWith("@/api/") || (source.startsWith("@/") && (isApp(importer) || /practiceBooks\.mjs/.test(importer ?? "")))) {
        return this.resolve(appSource + source.slice(2), importer, { skipSelf: true });
      }
      // Never reached: practiceBooks.mjs answers for what needs it. It would add megabytes.
      if (source === "pdfjs-dist/legacy/build/pdf.mjs" || source.startsWith("pdfjs-dist/legacy/build/pdf.worker")) return `\0${TRANSLATIONS}none`;
      // The API answers in English; the app's translations would only add weight.
      if (source.startsWith(TRANSLATIONS)) return `\0${source}`;
      return null;
    },
    load(id) {
      return id.startsWith(`\0${TRANSLATIONS}`) ? "export default {};" : null;
    },
    transform(code, id) {
      if (isTool(id)) {
        // A page has no process; an empty argv also keeps the "run as a program" part asleep.
        return { code: code.replace(/^#!.*\n/, "\n").replaceAll("process.argv", "[]"), map: null };
      }
      if (!isApp(id)) return null;
      const changed = REPLACED.reduce((text, [pattern, instead]) => text.replace(pattern, instead), code);
      return changed === code ? null : { code: changed, map: null };
    },
  };
}
