import { describe, expect, it } from "vitest";
import type { TFunction } from "i18next";
import {
  AiProviderError,
  classifyAiFailure,
  describeAiError,
  providerError,
} from "./aiProviderError";

// Returns the English default with {{placeholders}} filled, like i18next.
const t = ((_key: string, options: Record<string, unknown>) =>
  String(options.defaultValue).replace(/\{\{(\w+)\}\}/g, (_m, name) =>
    String(options[name]),
  )) as unknown as TFunction;

const reply = (status: number, body: unknown) =>
  new Response(typeof body === "string" ? body : JSON.stringify(body), {
    status,
  });

describe("providerError", () => {
  it("reads an account with no credit from Anthropic's answer", async () => {
    const error = await providerError(
      "Anthropic",
      reply(400, {
        type: "error",
        error: {
          type: "invalid_request_error",
          message:
            "Your credit balance is too low to access the Anthropic API.",
        },
      }),
    );
    expect(error.kind).toBe("credit");
    expect(error.status).toBe(400);
    expect(describeAiError(error, t)).toBe(
      "No credit left with Anthropic. Top up and try again.",
    );
  });

  it("treats OpenAI's insufficient_quota as no credit, not a rate limit", async () => {
    const error = await providerError(
      "OpenAI",
      reply(429, { error: { message: "You exceeded your current quota" } }),
    );
    expect(error.kind).toBe("credit");
  });

  it("reads a rejected key, a plain-text body and Mistral's message field", async () => {
    expect(
      (await providerError("X", reply(401, { message: "Unauthorized" }))).kind,
    ).toBe("key");
    const text = await providerError("X", reply(503, "Service down"));
    expect(text.kind).toBe("server");
    expect(text.reason).toBe("Service down");
  });

  it("classifies rate limits and unknown models", () => {
    expect(classifyAiFailure(429, "Too many requests")).toBe("rate");
    expect(classifyAiFailure(404, "model: nope not found")).toBe("model");
    expect(classifyAiFailure(418, "")).toBe("other");
  });
});

describe("describeAiError", () => {
  it("says the provider could not be reached on a network failure", () => {
    expect(describeAiError(new TypeError("Failed to fetch"), t)).toContain(
      "No connection",
    );
  });

  it("finds the provider error behind a re-thrown one", () => {
    const inner = new AiProviderError("Anthropic", 400, "credit", "");
    const outer = new Error(inner.message, { cause: inner });
    expect(describeAiError(outer, t)).toContain("No credit left");
  });

  it("shows the provider's words only for an unknown kind", () => {
    const error = new AiProviderError("X", 418, "other", "I am a teapot");
    expect(describeAiError(error, t)).toBe("X error: I am a teapot");
  });

  it("gives a short sentence for a known kind", () => {
    const error = new AiProviderError("Mistral", 500, "server", "");
    expect(describeAiError(error, t)).toBe(
      "Mistral is having problems. Try again later.",
    );
  });
});
