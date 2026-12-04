#!/usr/bin/env node
/**
 * Writes the Local API's OpenAPI description to a file, so the docs site can
 * show an API reference without the app running. It loads the same route
 * table the desktop app serves at GET /api/v1/openapi.json (through Vite, which
 * understands the TypeScript and the "@/" imports), so the two cannot differ.
 *
 * Usage: node scripts/write-openapi.mjs <output.json>
 * Needs the app's dependencies (pnpm install) in the repository root.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

/**
 * A short page and menu title from a route summary: the text before its first
 * aside ("(", ":", ";", ", ", ". " or " Body:"). Cuts closer than 12
 * characters from the start are skipped so a title never ends up a stub.
 */
export function shortTitle(summary) {
  const cuts = [" (", ": ", "; ", ", ", ". ", " Body:"]
    .map((marker) => summary.indexOf(marker))
    .filter((index) => index >= 12);
  return cuts.length ? summary.slice(0, Math.min(...cuts)).trim() : summary;
}

/**
 * The docs site's copy of the spec. Route summaries are long on purpose (the
 * MCP server's search_api matches on them), which makes poor page titles. Here
 * each operation gets a short summary, and the full text moves to its
 * description, shown under the title. The served spec is unchanged.
 */
export function forDocs(spec) {
  const copy = structuredClone(spec);
  for (const pathItem of Object.values(copy.paths)) {
    for (const operation of Object.values(pathItem)) {
      const full = operation.summary;
      if (typeof full !== "string") continue;
      const short = shortTitle(full);
      if (short === full) continue;
      operation.summary = short;
      operation.description = /[.!?]$/.test(full) ? full : `${full}.`;
    }
  }
  return copy;
}

/** Builds the OpenAPI document from the route table in src/api. */
export async function buildSpec(
  repoRoot = fileURLToPath(new URL("..", import.meta.url)),
) {
  const server = await createServer({
    configFile: false,
    root: repoRoot,
    logLevel: "error",
    appType: "custom",
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
    resolve: { alias: { "@": resolve(repoRoot, "src") } },
  });
  try {
    const { routes } = await server.ssrLoadModule("/src/api/routes/index.ts");
    const { buildOpenApi } = await server.ssrLoadModule("/src/api/openapi.ts");
    return buildOpenApi(routes);
  } finally {
    await server.close();
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const output = process.argv[2];
  if (!output) {
    console.error("Usage: node scripts/write-openapi.mjs <output.json>");
    process.exit(1);
  }
  const spec = forDocs(await buildSpec());
  mkdirSync(dirname(resolve(output)), { recursive: true });
  writeFileSync(output, `${JSON.stringify(spec, null, 2)}\n`);
  console.log(`Wrote ${Object.keys(spec.paths).length} API paths to ${output}`);
}
