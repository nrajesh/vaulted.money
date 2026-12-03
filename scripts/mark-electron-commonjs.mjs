/**
 * Marks the compiled Electron files in dist-electron/ as CommonJS by writing
 * dist-electron/package.json, so Node does not read them as ES modules (the
 * root package.json says "type": "module").
 *
 * This used to be `echo '{"type": "commonjs"}' > dist-electron/package.json`
 * in the electron:compile script. On Windows, pnpm runs scripts with cmd.exe,
 * which keeps the single quotes, so the file was not valid JSON and every
 * Windows build crashed at start ("Invalid package config"). Writing it from
 * Node works the same on every system.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export function markElectronCommonJs(outDir = "dist-electron") {
  mkdirSync(outDir, { recursive: true });
  const file = join(outDir, "package.json");
  writeFileSync(file, `${JSON.stringify({ type: "commonjs" })}\n`);
  return file;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  markElectronCommonJs(process.argv[2]);
}
