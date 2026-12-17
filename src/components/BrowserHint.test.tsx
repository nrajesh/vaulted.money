import { afterEach, describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { BrowserHint } from "./BrowserHint";

const setProp = (name: string, value: unknown) =>
  Object.defineProperty(navigator, name, { value, configurable: true });

afterEach(() => {
  Reflect.deleteProperty(navigator, "brave");
  Reflect.deleteProperty(navigator, "userAgent");
  Reflect.deleteProperty(window, "showDirectoryPicker");
});

describe("BrowserHint", () => {
  it("tells Brave users where to switch the feature on", async () => {
    setProp("brave", { isBrave: () => Promise.resolve(true) });
    render(<BrowserHint />);
    await waitFor(() =>
      expect(
        screen.getByText(/brave:\/\/flags\/#file-system-access-api/),
      ).toBeInTheDocument(),
    );
  });

  it("points Firefox users to another browser", async () => {
    setProp("userAgent", "Mozilla/5.0 Gecko/20100101 Firefox/130.0");
    render(<BrowserHint />);
    await waitFor(() =>
      expect(screen.getByText(/Use Chrome, Edge/)).toBeInTheDocument(),
    );
  });

  it("says nothing when the folder picker already works", async () => {
    setProp("brave", { isBrave: () => Promise.resolve(true) });
    Object.defineProperty(window, "showDirectoryPicker", {
      value: () => undefined,
      configurable: true,
    });
    render(<BrowserHint />);
    await Promise.resolve();
    expect(screen.queryByText(/Brave|Chrome/)).toBeNull();
  });
});
