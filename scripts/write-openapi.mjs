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
  const spec = await buildSpec();
  mkdirSync(dirname(resolve(output)), { recursive: true });
  writeFileSync(output, `${JSON.stringify(spec, null, 2)}\n`);
  console.log(`Wrote ${Object.keys(spec.paths).length} API paths to ${output}`);
}
