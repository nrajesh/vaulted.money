import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import {
  categorizeVendorsBulk,
  historicalMapping,
  useAutoCategorize,
} from "./useAutoCategorize";
import {
  AiConsentDeclinedError,
  clearAiConsent,
  getPendingAiConsent,
  hasAiConsent,
} from "@/utils/aiConsent";
import type { AIProvider } from "@/types/dataProvider";

vi.mock("./useAIConfig", () => ({
  useAIConfig: () => ({
    config: {
      provider: {
        id: "a",
        name: "Claude",
        type: "ANTHROPIC",
        baseUrl: "https://api.anthropic.com/v1/messages",
      },
      apiKey: "key",
    },
  }),
}));

const anthropic: AIProvider = {
  id: "a",
  name: "Claude",
  type: "ANTHROPIC",
  baseUrl: "https://api.anthropic.com/v1/messages",
};

describe("bulk categorize with Anthropic", () => {
  beforeEach(() => {
    localStorage.setItem(
      "vm.aiConsent",
      JSON.stringify(["https://api.anthropic.com"]),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it("refuses to send to an address that was not allowed", async () => {
    clearAiConsent();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      categorizeVendorsBulk(anthropic, "key", ["Alpha"], [], []),
    ).rejects.toBeInstanceOf(AiConsentDeclinedError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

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

describe("nothing is sent before the person allows it", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    localStorage.clear();
    clearAiConsent();
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("asks before one payee is categorised, and sends nothing when declined", async () => {
    const { result } = renderHook(() => useAutoCategorize());
    const outcome = result.current.autoCategorize("Alpha", [], []).then(
      () => "sent",
      (error: unknown) => error,
    );
    await vi.waitFor(() => expect(getPendingAiConsent()).not.toBeNull());
    expect(getPendingAiConsent()?.providerName).toBe(
      "Claude (api.anthropic.com)",
    );
    expect(fetchMock).not.toHaveBeenCalled();

    getPendingAiConsent()?.answer(false);
    expect(await outcome).toBeInstanceOf(AiConsentDeclinedError);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(hasAiConsent(anthropic)).toBe(false);
  });

  it("asks before a list of payees is categorised, and sends nothing when declined", async () => {
    const { result } = renderHook(() => useAutoCategorize());
    const outcome = result.current
      .autoCategorizeBulk(["Alpha", "Beta"], [], [])
      .then(
        () => "sent",
        (error: unknown) => error,
      );
    await vi.waitFor(() => expect(getPendingAiConsent()).not.toBeNull());
    expect(fetchMock).not.toHaveBeenCalled();

    getPendingAiConsent()?.answer(false);
    expect(await outcome).toBeInstanceOf(AiConsentDeclinedError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends only the payee, category and sub-category names, never anything else", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        content: [{ type: "text", text: '{"Alpha":{"categoryName":"Food"}}' }],
      }),
    });
    const { result } = renderHook(() => useAutoCategorize());
    const outcome = result.current.autoCategorizeBulk(
      ["Alpha"],
      [{ id: "c1", name: "Food" } as never],
      [{ id: "s1", name: "Groceries", category_id: "c1" } as never],
    );
    await vi.waitFor(() => expect(getPendingAiConsent()).not.toBeNull());
    getPendingAiConsent()?.answer(true);
    await outcome;

    const body = String(fetchMock.mock.calls[0][1].body);
    expect(body).toContain("Alpha");
    expect(body).toContain("Groceries");
    expect(body).not.toMatch(/amount|account|note|date/i);
  });
});
