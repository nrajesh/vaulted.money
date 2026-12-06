import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "./alert-dialog";

/*
 * The red "Delete 13 budgets" button used `bg-red-600` with the default
 * button's text colour, which is near-black in dark mode (3.7:1). Delete
 * buttons now use the destructive tokens, which are measured here per theme.
 */

const css = readFileSync(join(__dirname, "../../globals.css"), "utf8");

const token = (block: string, name: string): [number, number, number] => {
  const match = block.match(
    new RegExp(`--${name}:\\s*([\\d.]+)\\s+([\\d.]+)%\\s+([\\d.]+)%`),
  );
  if (!match) throw new Error(`token ${name} not found`);
  return [Number(match[1]), Number(match[2]), Number(match[3])];
};

const hslToLuminance = ([h, s, l]: [number, number, number]) => {
  const sat = s / 100;
  const light = l / 100;
  const a = sat * Math.min(light, 1 - light);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  const lin = (c: number) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  return 0.2126 * lin(f(0)) + 0.7152 * lin(f(8)) + 0.0722 * lin(f(4));
};

const ratio = (a: number, b: number) =>
  (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

const lightBlock = css.slice(css.indexOf(":root"), css.indexOf(".dark {"));
const darkBlock = css.slice(css.indexOf(".dark {"));

describe("destructive buttons", () => {
  it.each([
    ["light", lightBlock],
    ["dark", darkBlock],
  ])("text on the destructive colour reads in %s mode", (_name, block) => {
    const background = hslToLuminance(token(block, "destructive"));
    const text = hslToLuminance(token(block, "destructive-foreground"));
    expect(ratio(background, text)).toBeGreaterThanOrEqual(4.5);
  });

  it("an AlertDialogAction can be destructive, with the destructive colours", () => {
    render(
      <AlertDialog open>
        <AlertDialogContent>
          <AlertDialogTitle>Delete 13 budgets?</AlertDialogTitle>
          <AlertDialogDescription>Sure?</AlertDialogDescription>
          <AlertDialogAction destructive>Delete 13 budgets</AlertDialogAction>
        </AlertDialogContent>
      </AlertDialog>,
    );
    const button = screen.getByRole("button", { name: "Delete 13 budgets" });
    expect(button).toHaveClass("bg-destructive", "text-destructive-foreground");
    expect(button).not.toHaveClass("bg-primary");
  });
});

describe("sidebar group labels", () => {
  it.each([
    ["light", lightBlock],
    ["dark", darkBlock],
  ])("read at 4.5:1 or more in %s mode", (_name, block) => {
    const label = hslToLuminance(token(block, "sidebar-label"));
    const background = hslToLuminance(token(block, "sidebar-background"));
    expect(ratio(label, background)).toBeGreaterThanOrEqual(4.5);
  });
});
