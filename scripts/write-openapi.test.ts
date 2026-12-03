/**
 * The docs site's API reference is built by scripts/write-openapi.mjs. It must
 * produce exactly what the desktop app serves at GET /api/v1/openapi.json.
 */
import { describe, expect, it } from "vitest";
import { buildOpenApi } from "@/api/openapi";
import { routes } from "@/api/routes";
// @ts-expect-error -- plain .mjs script without type declarations
import { buildSpec } from "./write-openapi.mjs";

describe("write-openapi", () => {
  it("builds the same OpenAPI document the app serves", async () => {
    const spec = await buildSpec(process.cwd());
    expect(spec).toEqual(buildOpenApi(routes));
    expect(Object.keys(spec.paths).length).toBeGreaterThan(50);
  }, 30_000);
});
