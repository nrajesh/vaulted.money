import { describe, expect, it } from "vitest";
import { opensFilePicker } from "@/lib/quickHideStartup";

describe("opensFilePicker", () => {
  const html = (markup: string) => {
    document.body.innerHTML = markup;
    return document.body;
  };

  it("is true for a file input and for a label that points at one", () => {
    const body = html(
      '<input id="f" type="file"><label for="f"><span id="t">Choose</span></label>',
    );
    expect(opensFilePicker(body.querySelector("#f"))).toBe(true);
    expect(opensFilePicker(body.querySelector("#t"))).toBe(true);
  });

  it("is false for other controls and for non-elements", () => {
    const body = html(
      '<input id="x" type="text"><label for="x"><span id="l">Name</span></label><button id="b">Go</button>',
    );
    expect(opensFilePicker(body.querySelector("#x"))).toBe(false);
    expect(opensFilePicker(body.querySelector("#l"))).toBe(false);
    expect(opensFilePicker(body.querySelector("#b"))).toBe(false);
    expect(opensFilePicker(null)).toBe(false);
    expect(opensFilePicker(window)).toBe(false);
  });
});
