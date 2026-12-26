import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import i18n from "@/i18n/config";
import LanguagePage from "./LanguagePage";

describe("LanguagePage", () => {
  afterEach(async () => {
    localStorage.clear();
    await i18n.changeLanguage("en");
  });

  it("switches language and offers its text as a start for a custom one", async () => {
    render(
      <MemoryRouter>
        <LanguagePage />
      </MemoryRouter>,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Add custom language" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Dutch" }));

    await waitFor(() => expect(i18n.language).toBe("nl"));
    await waitFor(() =>
      expect(document.querySelector("textarea")?.value).toContain("Annuleren"),
    );
  });
});
