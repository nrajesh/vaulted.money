/**
 * Lets the practice terminal bundle the real cli/vaulted.mjs for the browser:
 * what it imports from Node (and the connection lookup in mcp/server.mjs) comes
 * from src/scripts/cli/node-stand-ins.mjs instead. Other files are untouched.
 */
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const standIns = resolve(dirname(fileURLToPath(import.meta.url)), "../scripts/cli/node-stand-ins.mjs");
const isTool = (id) => /\/cli\/vaulted\.mjs(\?|$)/.test((id ?? "").replaceAll("\\", "/"));

export default function vaultedCli() {
  return {
    name: "vaulted-cli-in-the-browser",
    enforce: "pre",
    resolveId(_source, importer) {
      return isTool(importer) ? standIns : null;
    },
    transform(code, id) {
      if (!isTool(id)) return null;
      // A page has no process; an empty argv also keeps the "run as a program" part asleep.
      return { code: code.replace(/^#!.*\n/, "\n").replaceAll("process.argv", "[]"), map: null };
    },
  };
}
