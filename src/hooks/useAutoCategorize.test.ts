import { afterEach, describe, expect, it, vi } from "vitest";
import { categorizeVendorsBulk, historicalMapping } from "./useAutoCategorize";
import type { AIProvider } from "@/types/dataProvider";

const anthropic: AIProvider = {
  id: "a",
  name: "Claude",
  type: "ANTHROPIC",
  baseUrl: "https://api.anthropic.com/v1/messages",
};

describe("bulk categorize with Anthropic", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("calls the Messages API with browser access and reads the text block", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        content: [
          { type: "thinking", thinking: "hmm" },
          { type: "text", text: '{"Alpha":{"categoryName":"Food"}}' },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await categorizeVendorsBulk(
      anthropic,
      "key",
      ["Alpha"],
      [],
      [],
    );

    expect(result.Alpha.categoryName).toBe("Food");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(anthropic.baseUrl);
    expect(init.headers).toMatchObject({
      "x-api-key": "key",
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    });
  });
});

describe("copying a category from the same payee", () => {
  const row = (id: string, category: string) =>
    ({ id, vendor: "Alpha", category }) as never;

  it("never copies from the transaction being edited", () => {
    const rows = [row("editing", "Wrong"), row("older", "Food")];
    expect(historicalMapping("alpha", rows, "editing")?.categoryName).toBe(
      "Food",
    );
    expect(historicalMapping("alpha", [rows[0]], "editing")).toBeNull();
  });
});
