import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { DocumentTitle } from "./DocumentTitle";

const HOME_TITLE = "Vaulted Money — private, local-first personal finance";

const titleAt = (path: string) => {
  render(
    <MemoryRouter initialEntries={[path]}>
      <DocumentTitle />
    </MemoryRouter>,
  );
  return document.title;
};

describe("DocumentTitle", () => {
  beforeEach(() => {
    document.title = HOME_TITLE;
  });
  afterEach(() => {
    document.title = HOME_TITLE;
  });

  it.each([
    ["/dashboard", "Overview · Vaulted Money"],
    ["/transactions", "Transactions · Vaulted Money"],
    ["/scheduled", "Scheduled transactions · Vaulted Money"],
    ["/vendors", "Payees · Vaulted Money"],
    ["/connect-agent", "AI & agents · Vaulted Money"],
    ["/reports/essential", "Reports: Simple · Vaulted Money"],
    ["/reports/advanced", "Reports: Detailed · Vaulted Money"],
    ["/ledgers", "Ledgers · Vaulted Money"],
    ["/privacy", "Privacy policy · Vaulted Money"],
    ["/terms", "Terms of use · Vaulted Money"],
    ["/no-such-page", "Page not found · Vaulted Money"],
  ])("%s is titled %s", (path, title) => {
    expect(titleAt(path)).toBe(title);
  });

  it("leaves the homepage title alone", () => {
    expect(titleAt("/")).toBe(HOME_TITLE);
  });
});
