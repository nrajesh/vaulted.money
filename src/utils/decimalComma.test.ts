import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { acceptDecimalComma } from "./decimalComma";

/*
 * A phone set to a European region has only a comma on its number keypad. The
 * page is in English, so a number field threw the comma away: 4,5 became 45.
 *
 * jsdom has no execCommand and does not type by itself, so this stands in for
 * the browser: `press` sends the events a real key sends, in the same order.
 */
let stop: () => void;

function field(step?: string, type = "number") {
  const input = document.createElement("input");
  input.type = type;
  if (step) input.step = step;
  document.body.append(input);
  input.focus();
  // What the field shows; `value` is empty while a number ends in a dot.
  let shown = "";
  const write = (text: string) => {
    shown = text;
    input.value = text;
  };
  document.execCommand = vi.fn((command: string, _ui, text) => {
    if (command === "selectAll") shown = "";
    if (command === "insertText") write(shown + text);
    return true;
  }) as typeof document.execCommand;
  const press = (key: string, how: "desktop" | "iphone" | "android") => {
    if (how !== "android") {
      const down = new KeyboardEvent("keydown", {
        key,
        bubbles: true,
        cancelable: true,
      });
      if (!input.dispatchEvent(down)) return;
    }
    // iPhones blank the character a number field is about to refuse.
    const data = how === "iphone" && key === "," ? "" : key;
    const before = new InputEvent("beforeinput", {
      data,
      inputType: "insertText",
      bubbles: true,
      cancelable: true,
    });
    if (!input.dispatchEvent(before)) return;
    if (type !== "number" || /[\d.-]/.test(data)) write(shown + data);
  };
  return {
    type: (text: string, how: "desktop" | "iphone" | "android") => {
      for (const key of text) press(key, how);
      return shown;
    },
  };
}

describe("acceptDecimalComma", () => {
  beforeEach(() => {
    stop = acceptDecimalComma(document);
  });
  afterEach(() => {
    stop();
    document.body.replaceChildren();
  });

  it.each(["desktop", "iphone", "android"] as const)(
    "reads 4,5 as 4.5, not 45 (%s)",
    (how) => {
      expect(field("0.01").type("4,5", how)).toBe("4.5");
    },
  );

  it("still takes a dot, a minus and cents", () => {
    expect(field("0.01").type("12.34", "desktop")).toBe("12.34");
    expect(field("0.01").type("-7,25", "android")).toBe("-7.25");
  });

  it.each(["desktop", "iphone", "android"] as const)(
    "reads 1,234 as a thousand, because money has no third decimal (%s)",
    (how) => {
      expect(field("0.01").type("1,234", how)).toBe("1234");
      expect(field("0.01").type("1,234.56", how)).toBe("1234.56");
      expect(field("0.01").type("1,234,567", how)).toBe("1234567");
    },
  );

  it("keeps three decimals typed with a dot, or after a leading zero", () => {
    expect(field("0.01").type("1.234", "desktop")).toBe("1.234");
    expect(field("0.01").type("0,125", "desktop")).toBe("0.125");
  });

  it("keeps every decimal of an exchange rate", () => {
    expect(field("0.0001").type("1,0852", "iphone")).toBe("1.0852");
  });

  it("leaves ordinary text fields alone", () => {
    expect(field(undefined, "text").type("bread, milk", "desktop")).toBe(
      "bread, milk",
    );
  });
});
