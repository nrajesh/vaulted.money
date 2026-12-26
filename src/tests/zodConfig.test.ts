import { expect, it } from "vitest";
import "@/zodConfig";
import { z } from "zod";

// The setting is made on zod's core; the page's security policy blocks the
// generated code that zod would use without it.
it("turns off zod's generated validators for every schema", () => {
  expect(z.config().jitless).toBe(true);
});
