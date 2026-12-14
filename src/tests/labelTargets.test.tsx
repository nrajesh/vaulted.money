import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "fs";
import { join } from "path";
import { render, screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from "@/components/ui/form";
import { Combobox } from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";

/*
 * The browser's Issues panel reports "Incorrect use of <label for=FORM_ELEMENT>"
 * when a label points at an id that is not on the page. Two causes are guarded
 * here: a Combobox inside a form field (cmdk picks its input's id, so the
 * FormLabel pointed at nothing), and a hand-written htmlFor with no matching id.
 */

function Demo() {
  const form = useForm({ defaultValues: { account: "", note: "" } });
  return (
    <Form {...form}>
      <FormField
        control={form.control}
        name="account"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Account</FormLabel>
            <Combobox
              options={[{ value: "a", label: "Checking" }]}
              value={field.value}
              onChange={field.onChange}
              placeholder="Pick"
            />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="note"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Note</FormLabel>
            <FormControl>
              <Input {...field} />
            </FormControl>
          </FormItem>
        )}
      />
    </Form>
  );
}

describe("form labels point at a real control", () => {
  it("a Combobox in a form field is labelled by its FormLabel", () => {
    render(<Demo />);
    const label = screen.getByText("Account", { selector: "label" });
    // `control` is what the browser resolves `for` to; null means a dead label.
    const input = (label as HTMLLabelElement).control;
    expect(input?.tagName).toBe("INPUT");
    expect(input).toHaveAttribute("cmdk-input");
  });

  it("a FormControl input is still labelled by its FormLabel", () => {
    render(<Demo />);
    expect(screen.getByLabelText("Note").tagName).toBe("INPUT");
  });

  it("every label in the demo form has a matching element", () => {
    const { container } = render(<Demo />);
    for (const label of container.querySelectorAll("label[for]")) {
      expect(
        container.querySelector(`[id="${label.getAttribute("for")}"]`),
        `label for="${label.getAttribute("for")}"`,
      ).not.toBeNull();
    }
  });
});

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return walk(path);
    return path.endsWith(".tsx") && !path.endsWith(".test.tsx") ? [path] : [];
  });

describe("hand-written htmlFor", () => {
  it('has an id="…" with the same name in the same file', () => {
    const orphans: string[] = [];
    for (const file of walk("src")) {
      const source = readFileSync(file, "utf8");
      for (const match of source.matchAll(/htmlFor="([^"]+)"/g)) {
        const id = match[1];
        // A Combobox renders its `inputId` as the id of its search input.
        if (!new RegExp(`(?<![A-Za-z])(id|inputId)="${id}"`).test(source))
          orphans.push(`${file}: ${id}`);
      }
    }
    expect(orphans).toEqual([]);
  });
});
