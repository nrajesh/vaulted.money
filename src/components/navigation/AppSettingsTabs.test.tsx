import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AppSettingsTabs } from "./AppSettingsTabs";

/*
 * Space audit F10. On a phone the tabs are one row that scrolls sideways (two
 * wrapped rows cost 78px), and the selected tab is scrolled into view. At
 * Large and Larger text they wrap instead, so every tab stays on screen.
 */

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppSettingsTabs />
    </MemoryRouter>,
  );

describe("AppSettingsTabs", () => {
  it("is one scrolling row on a phone and wraps from 640px", () => {
    renderAt("/settings");
    const nav = screen.getByRole("navigation", { name: "App settings" });
    expect(nav.className).toContain("overflow-x-auto");
    expect(nav.className).not.toMatch(/(^|\s)flex-wrap/);
    expect(nav.className).toContain("sm:flex-wrap");
  });

  it("wraps at Large and Larger text, whatever the screen width", () => {
    renderAt("/settings");
    const nav = screen.getByRole("navigation", { name: "App settings" });
    expect(nav.className).toContain(
      "[html[data-text-size='large']_&]:flex-wrap",
    );
    expect(nav.className).toContain(
      "[html[data-text-size='larger']_&]:flex-wrap",
    );
  });

  it("gives each tab a 48px tap area without making the strip taller", () => {
    renderAt("/settings");
    for (const link of screen.getAllByRole("link")) {
      expect(link.className).toContain("touch-target");
    }
  });

  it("scrolls the selected tab into view when the row overflows", () => {
    // jsdom has no layout: report a 300px row holding 520px of tabs, with the
    // selected tab 400px in and 100px wide.
    const restore: Array<() => void> = [];
    const fake = (
      proto: object,
      name: string,
      value: (element: HTMLElement) => number,
    ) => {
      const original = Object.getOwnPropertyDescriptor(proto, name);
      Object.defineProperty(proto, name, {
        configurable: true,
        get(this: HTMLElement) {
          return value(this);
        },
      });
      restore.push(() => {
        if (original) Object.defineProperty(proto, name, original);
        else delete (proto as Record<string, unknown>)[name];
      });
    };
    const isNav = (element: HTMLElement) => element.tagName === "NAV";
    fake(Element.prototype, "scrollWidth", (e) => (isNav(e) ? 520 : 0));
    fake(Element.prototype, "clientWidth", (e) => (isNav(e) ? 300 : 0));
    fake(HTMLElement.prototype, "offsetLeft", () => 400);
    fake(HTMLElement.prototype, "offsetWidth", () => 100);
    try {
      renderAt("/backup");
      const nav = screen.getByRole("navigation", { name: "App settings" });
      // 400 - (300 - 100) / 2: the tab sits in the middle of the row.
      expect(nav.scrollLeft).toBe(300);
    } finally {
      restore.forEach((undo) => undo());
    }
  });

  it("leaves the row alone when every tab already fits", () => {
    renderAt("/backup");
    const nav = screen.getByRole("navigation", { name: "App settings" });
    expect(nav.scrollLeft).toBe(0);
  });
});
