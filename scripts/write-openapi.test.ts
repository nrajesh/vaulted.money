/**
 * The docs site's API reference is built by scripts/write-openapi.mjs. It must
 * produce exactly what the desktop app serves at GET /api/v1/openapi.json.
 */
import { describe, expect, it } from "vitest";
import { buildOpenApi } from "@/api/openapi";
import { routes } from "@/api/routes";
// @ts-expect-error -- plain .mjs script without type declarations
import {
  buildSpec,
  DOWNLOAD_NOTE,
  forDocs,
  shortTitle,
} from "./write-openapi.mjs";

describe("write-openapi", () => {
  it("builds the same OpenAPI document the app serves", async () => {
    const spec = await buildSpec(process.cwd());
    expect(spec).toEqual(buildOpenApi(routes));
    expect(Object.keys(spec.paths).length).toBeGreaterThan(50);
  }, 30_000);

  it("cuts a summary at its first aside", () => {
    expect(
      shortTitle("Create a ledger (names are unique, ignoring case)"),
    ).toBe("Create a ledger");
    expect(
      shortTitle(
        'Import a backup: mode "add" puts its ledgers beside the existing ones',
      ),
    ).toBe("Import a backup");
    expect(
      shortTitle("Change global settings. Body: any of {base_currency}"),
    ).toBe("Change global settings");
    expect(
      shortTitle(
        "Download an unencrypted backup of everything, or one ledger with ?ledger_id=",
      ),
    ).toBe("Download an unencrypted backup of everything");
    expect(shortTitle("Liveness check")).toBe("Liveness check");
    // Too close to the start to be a title: keep looking for a later cut.
    expect(shortTitle("Rename (x), a vendor")).toBe("Rename (x), a vendor");
  });

  it("gives the docs short titles and keeps the full summary as the description", async () => {
    const served = buildOpenApi(routes);
    const docs = forDocs(served);
    expect(Object.keys(docs.paths)).toEqual(Object.keys(served.paths));
    for (const [path, item] of Object.entries(served.paths)) {
      for (const [method, operation] of Object.entries(
        item as Record<string, { summary: string }>,
      )) {
        const short = (
          docs.paths[path] as Record<
            string,
            { summary: string; description?: string }
          >
        )[method];
        expect(
          operation.summary.startsWith(short.summary),
          `${method} ${path}`,
        ).toBe(true);
        expect(short.summary.length, `${method} ${path}`).toBeLessThanOrEqual(
          80,
        );
        if (short.summary !== operation.summary) {
          expect(short.description).toContain(operation.summary);
        }
      }
    }
    // The overview page links to the downloadable copy of the served spec.
    expect(docs.info.description).toContain(served.info.description);
    expect(docs.info.description).toContain(DOWNLOAD_NOTE);
    expect(DOWNLOAD_NOTE).toContain("(/openapi.json)");
    // The served spec is not touched (the MCP server searches its summaries).
    expect(served).toEqual(buildOpenApi(routes));
  });
});
