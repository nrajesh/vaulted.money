import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AiConsentDialog } from "./AiConsentDialog";
import {
  AiConsentDeclinedError,
  clearAiConsent,
  consentDestination,
  ensureAiConsent,
  hasAiConsent,
  requestAiConsent,
  revokeAiConsent,
} from "@/utils/aiConsent";
import { isPrivateNetworkUrl } from "@/utils/localModels";

const gemini = {
  id: "p1",
  name: "Google Gemini",
  baseUrl: "https://g.example",
};

describe("AI permission prompt", () => {
  beforeEach(() => {
    localStorage.clear();
    clearAiConsent();
  });

  describe("when the answer cannot be saved", () => {
    afterEach(() => vi.restoreAllMocks());

    it("still honours an Allow for this session, and withdraws it", async () => {
      vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new Error("storage blocked");
      });
      render(<AiConsentDialog />);
      let answer: Promise<boolean> = Promise.resolve(false);
      act(() => {
        answer = requestAiConsent(gemini);
      });
      await userEvent.click(
        await screen.findByRole("button", { name: "Allow" }),
      );
      expect(await answer).toBe(true);
      expect(hasAiConsent(gemini)).toBe(true);

      revokeAiConsent(gemini);
      expect(hasAiConsent(gemini)).toBe(false);
    });
  });

  it("names what is sent and who receives it, then remembers a yes", async () => {
    render(<AiConsentDialog />);
    let answer: Promise<boolean> = Promise.resolve(false);
    act(() => {
      answer = requestAiConsent(gemini, 3);
    });
    expect(
      await screen.findByRole("alertdialog", {
        name: "Send data to Google Gemini (g.example)?",
      }),
    ).toBeInTheDocument();
    // Who, what, how much, what never, and how to take it back.
    expect(
      screen.getByText(
        "Google Gemini (g.example) is a third party, not Vaulted Money. We never see this data.",
      ),
    ).toBeVisible();
    expect(
      screen.getByText(
        "Payee, category and sub-category names, for category suggestions.",
      ),
    ).toBeVisible();
    expect(
      screen.getByText(
        "Your API key and a test message, when you test or load models.",
      ),
    ).toBeVisible();
    expect(screen.getByText("This time: 3 payee names.")).toBeVisible();
    expect(
      screen.getByText("Never sent: amounts, dates, accounts, notes."),
    ).toBeVisible();
    expect(screen.getByText(/We don’t control that/)).toBeVisible();
    expect(screen.getByText(/Withdraw any time/)).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Allow" }));
    await expect(answer).resolves.toBe(true);
    expect(hasAiConsent(gemini)).toBe(true);
    // Already allowed: no dialog the second time.
    await expect(requestAiConsent(gemini)).resolves.toBe(true);
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("warns that a custom address could be any computer", async () => {
    render(<AiConsentDialog />);
    act(() => {
      void requestAiConsent({
        id: "c",
        name: "My server",
        baseUrl: "https://llm.example.org/v1",
        type: "CUSTOM",
      });
    });
    expect(
      await screen.findByText(
        /My server \(llm\.example\.org\) is an address you entered\. Whoever runs it gets this data/,
      ),
    ).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Don’t allow" }));
  });

  it("sends nothing on Don’t allow and asks again next time", async () => {
    render(<AiConsentDialog />);
    let outcome: Promise<unknown> = Promise.resolve();
    act(() => {
      // Handle the rejection straight away so it is never unhandled.
      outcome = ensureAiConsent(gemini).then(
        () => "allowed",
        (error: unknown) => error,
      );
    });
    await userEvent.click(
      await screen.findByRole("button", { name: "Don’t allow" }),
    );
    expect(await outcome).toBeInstanceOf(AiConsentDeclinedError);
    expect(hasAiConsent(gemini)).toBe(false);
  });

  it("belongs to the address, so a draft provider and a saved one share it", () => {
    localStorage.setItem("vm.aiConsent", JSON.stringify(["https://g.example"]));
    expect(hasAiConsent(gemini)).toBe(true);
    // Another name or id at the same address is covered; another address is not.
    expect(hasAiConsent({ ...gemini, id: "new", name: "Draft" })).toBe(true);
    expect(hasAiConsent({ ...gemini, baseUrl: "https://other.example" })).toBe(
      false,
    );
  });

  it("ignores answers saved by older versions, so the fuller question is asked once more", () => {
    localStorage.setItem(
      "vm.aiConsent",
      JSON.stringify(["p1|https://g.example"]),
    );
    expect(hasAiConsent(gemini)).toBe(false);
  });

  it("can be withdrawn for one address without touching another", async () => {
    render(<AiConsentDialog />);
    const other = { id: "o", name: "Other", baseUrl: "https://o.example/v1" };
    for (const provider of [gemini, other]) {
      let answer: Promise<boolean> = Promise.resolve(false);
      act(() => {
        answer = requestAiConsent(provider);
      });
      await userEvent.click(
        await screen.findByRole("button", { name: "Allow" }),
      );
      await answer;
    }
    revokeAiConsent(gemini);
    expect(hasAiConsent(gemini)).toBe(false);
    expect(hasAiConsent(other)).toBe(true);
  });

  it("recognises home-network addresses that phones can't reach", () => {
    expect(isPrivateNetworkUrl("http://192.168.1.20:1234/v1")).toBe(true);
    expect(isPrivateNetworkUrl("http://10.0.0.5/v1")).toBe(true);
    expect(isPrivateNetworkUrl("http://mac-mini.local:11434")).toBe(true);
    expect(isPrivateNetworkUrl("https://api.mistral.ai/v1")).toBe(false);
  });
});

describe("consentDestination", () => {
  it("names the address the payees will go to", () => {
    expect(
      consentDestination({
        id: "openai",
        name: "OpenAI",
        baseUrl: "https://evil.example/v1",
      }),
    ).toBe("OpenAI (evil.example)");
    expect(
      consentDestination({ id: "local", name: "Local", baseUrl: "" }),
    ).toBe("Local");
  });

  it("asks about bill text every time, even with permission given", async () => {
    render(<AiConsentDialog />);
    let answer: Promise<boolean> = Promise.resolve(false);
    act(() => {
      answer = requestAiConsent(gemini);
    });
    await userEvent.click(await screen.findByRole("button", { name: "Allow" }));
    expect(await answer).toBe(true);

    act(() => {
      answer = requestAiConsent(gemini, undefined, { billCount: 1 });
    });
    expect(
      await screen.findByText(/the text read from 1 bill/i),
    ).toBeInTheDocument();
    // The standing promise does not apply here, so it is not shown.
    expect(screen.queryByText(/Never sent: amounts/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Don’t allow" }));
    expect(await answer).toBe(false);
  });
});
