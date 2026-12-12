import { describe, expect, it } from "vitest";
import fs from "fs";
import path from "path";
// @ts-expect-error -- plain .mjs script without type declarations
import { buildContentSecurityPolicy } from "./contentSecurityPolicy.mjs";

describe("content security policy", () => {
  it("keeps scripts to the site itself on the real site", () => {
    const policy: string = buildContentSecurityPolicy();
    expect(policy).toContain(
      "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval';",
    );
    expect(policy).toContain("worker-src 'self' blob:;");
    expect(policy).not.toContain("vercel");
    expect(policy).not.toContain("pusher");
  });

  it("lets Vercel's preview toolbar load on preview builds only", () => {
    const policy: string = buildContentSecurityPolicy({ vercelPreview: true });
    expect(policy).toContain(
      "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://vercel.live;",
    );
    expect(policy).toContain("wss://ws-us3.pusher.com");
    expect(policy).toContain("default-src 'self';");
  });

  it("sends the login cookie with the manifest request", () => {
    const html = fs.readFileSync(
      path.resolve(process.cwd(), "index.html"),
      "utf8",
    );
    expect(html).toMatch(
      /<link rel="manifest"[^>]*crossorigin="use-credentials"/,
    );
  });
});
