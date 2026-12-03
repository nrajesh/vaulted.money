/**
 * Keeps documentation/DATA_FLOWS.md ("Where your data goes") honest.
 *
 * The page is a privacy promise: it lists every way data can leave the
 * device. If someone adds a built-in AI provider or changes the exchange-rate
 * service, this test fails until the page names it too.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { FRANKFURTER_API_BASE_URL } from "@/constants/frankfurter";

const root = resolve(__dirname, "../..");
const page = readFileSync(resolve(root, "documentation/DATA_FLOWS.md"), "utf8");

/** Each built-in AI provider's address, read from the provider dialog's presets. */
const builtInAiHosts = (): string[] => {
  const source = readFileSync(
    resolve(root, "src/components/management/AddEditAIProviderDialog.tsx"),
    "utf8",
  );
  const endpoints = [...source.matchAll(/endpoint:\s*"(https:\/\/[^"]+)"/g)];
  return endpoints.map((match) => new URL(match[1]).host);
};

describe("documentation/DATA_FLOWS.md", () => {
  it("names every outside host the app calls", () => {
    const hosts = [new URL(FRANKFURTER_API_BASE_URL).host, ...builtInAiHosts()];
    // Guard the guard: if the presets move, the regex finds nothing.
    expect(hosts.length).toBeGreaterThanOrEqual(6);
    for (const host of hosts) {
      expect(page, `DATA_FLOWS.md should name ${host}`).toContain(host);
    }
  });

  it("has one heading per flow, in order", () => {
    const headings = [...page.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());
    expect(headings).toEqual([
      "Your AI provider",
      "Exchange rates (Frankfurter)",
      "Your own cloud folder",
      "Your AI agent",
      "Files you export",
      "The website host (Cloudflare)",
    ]);
  });
});
