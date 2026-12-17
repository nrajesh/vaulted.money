import { afterEach, describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { BraveHint } from "./BraveHint";

const setBrave = (value: unknown) =>
  Object.defineProperty(navigator, "brave", { value, configurable: true });

afterEach(() => {
  Reflect.deleteProperty(navigator, "brave");
});

describe("BraveHint", () => {
  it("tells Brave users where to switch the feature on", async () => {
    setBrave({ isBrave: () => Promise.resolve(true) });
    render(<BraveHint />);
    await waitFor(() =>
      expect(
        screen.getByText(/brave:\/\/flags\/#file-system-access-api/),
      ).toBeInTheDocument(),
    );
  });

  it("says nothing in other browsers", async () => {
    render(<BraveHint />);
    await Promise.resolve();
    expect(screen.queryByText(/Brave/)).toBeNull();
  });
});
