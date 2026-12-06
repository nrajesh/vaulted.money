import { describe, expect, it } from "vitest";
import { isTextEditingTarget } from "./isTextEditingTarget";

const make = (html: string) => {
  const host = document.createElement("div");
  host.innerHTML = html;
  return host.firstElementChild as HTMLElement;
};

describe("isTextEditingTarget", () => {
  it.each([
    '<input type="text">',
    "<input>",
    '<input type="search">',
    '<input type="number">',
    "<textarea></textarea>",
    "<select></select>",
  ])("is true for %s", (html) => {
    expect(isTextEditingTarget(make(html))).toBe(true);
  });

  it.each([
    '<input type="checkbox">',
    '<input type="radio">',
    '<input type="button">',
    "<button>Go</button>",
    "<div></div>",
  ])("is false for %s", (html) => {
    expect(isTextEditingTarget(make(html))).toBe(false);
  });

  it("is false for the document and for nothing", () => {
    expect(isTextEditingTarget(document)).toBe(false);
    expect(isTextEditingTarget(null)).toBe(false);
  });
});
