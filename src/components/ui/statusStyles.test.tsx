import { describe, expect, it } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { Toaster } from "@/components/ui/toaster";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "@/hooks/use-toast";
import { statusClasses, type StatusKind } from "@/components/ui/statusStyles";

/*
 * Messages follow one standard: errors red, warnings yellow, info blue (white
 * in dark mode), success green, always at the top. Text must stay readable.
 */

// Tailwind's palette values for the shades used in statusStyles.ts.
const palette: Record<string, string> = {
  "red-50": "#fef2f2",
  "red-100": "#fee2e2",
  "red-900": "#7f1d1d",
  "red-950": "#450a0a",
  "amber-50": "#fffbeb",
  "amber-100": "#fef3c7",
  "amber-900": "#78350f",
  "amber-950": "#451a03",
  "blue-50": "#eff6ff",
  "blue-900": "#1e3a8a",
  "slate-950": "#020617",
  white: "#ffffff",
  "green-50": "#f0fdf4",
  "green-100": "#dcfce7",
  "green-900": "#14532d",
  "green-950": "#052e16",
};

const luminance = (hex: string) => {
  const channels = [1, 3, 5].map((i) => {
    const value = parseInt(hex.slice(i, i + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
};

const contrast = (a: string, b: string) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

/** The shade written after a prefix such as "bg-" in the class string. */
const shade = (classes: string, prefix: string, dark: boolean) => {
  const tokens = classes
    .split(" ")
    .filter((c) => c.startsWith("dark:") === dark);
  const token = tokens
    .map((c) => c.replace(/^dark:/, ""))
    .find((c) => c.startsWith(prefix));
  return token?.slice(prefix.length);
};

describe("message colours", () => {
  const kinds = Object.keys(statusClasses) as StatusKind[];

  it.each(kinds)("%s text passes 4.5:1 in light and dark", (kind) => {
    const classes = statusClasses[kind];
    for (const dark of [false, true]) {
      const text = shade(classes, "text-", dark);
      const background = shade(classes, "bg-", dark);
      expect(text, `${kind} text (${dark ? "dark" : "light"})`).toBeDefined();
      expect(background).toBeDefined();
      expect(
        contrast(palette[text!], palette[background!]),
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("uses red for errors, yellow for warnings, blue for info", () => {
    expect(statusClasses.error).toContain("red");
    expect(statusClasses.warning).toContain("amber");
    expect(statusClasses.info).toContain("blue");
    // Info turns white in dark mode.
    expect(statusClasses.info).toContain("dark:text-white");
  });
});

describe("pop-up messages", () => {
  it.each([
    ["destructive", "red", "Error"],
    ["warning", "amber", "Warning"],
    ["info", "blue", "Info"],
    ["success", "green", "Success"],
  ] as const)(
    "a %s message gets its colour and an icon",
    async (variant, colour, title) => {
      const { container } = render(<Toaster />);
      await act(async () => {
        toast({ title, variant });
      });
      const message = (await screen.findByText(title)).closest("li")!;
      expect(message.className).toContain(`bg-${colour}-50`);
      expect(message.querySelector("svg[aria-hidden='true']")).not.toBeNull();
      // Always at the top of the screen, never the bottom.
      const viewport = container.ownerDocument.querySelector("ol");
      expect(viewport?.className).toContain("top-0");
      expect(viewport?.className).not.toContain("bottom-0");
    },
  );
});

describe("inline alerts", () => {
  it("share the message colours", () => {
    render(
      <Alert variant="warning">
        <AlertDescription>Careful</AlertDescription>
      </Alert>,
    );
    expect(screen.getByRole("alert").className).toContain("bg-amber-50");
  });
});
