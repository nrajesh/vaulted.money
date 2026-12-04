/**
 * The clickable map on "Where your data goes" must say the same thing as the
 * page under it: same flows, same order, and only the website itself running
 * without the reader starting it.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { FLOWS } from "../src/data/flows.mjs";

const page = readFileSync(resolve(__dirname, "../../documentation/DATA_FLOWS.md"), "utf8");
const headings = [...page.matchAll(/^## (.+)$/gm)].map((match) => match[1].trim());

describe("data-flow map", () => {
  it("matches the page headings, in order", () => {
    expect(FLOWS.map((flow) => flow.heading)).toEqual(headings);
  });

  it("marks only the website host as always on", () => {
    const alwaysOn = FLOWS.filter((flow) => !flow.offByDefault).map((flow) => flow.heading);
    expect(alwaysOn).toEqual(["The website host (Cloudflare)"]);
  });

  it("gives every flow a box name, what it sends and when, and a unique id", () => {
    for (const flow of FLOWS) {
      expect(flow.box && flow.sends && flow.when, flow.heading).toBeTruthy();
    }
    expect(new Set(FLOWS.map((flow) => flow.id)).size).toBe(FLOWS.length);
  });
});
