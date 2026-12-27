/** The practice session: the real tool from cli/vaulted.mjs, talking to made-up books. */
import { run } from "../../../../cli/vaulted.mjs";
import { practiceApi } from "../../data/practiceBooks.mjs";
import { splitWords } from "./commands.mjs";

export function createPractice({ now = () => new Date() } = {}) {
  let api = practiceApi({ now });
  return {
    reset() {
      api = practiceApi({ now });
    },
    /** Runs one line. Resolves to what a terminal would show and whether it worked. */
    async run(line) {
      const lines = [];
      const print = (text) => lines.push(text);
      let words;
      try {
        words = splitWords(line);
      } catch (error) {
        return { ok: false, text: error.message };
      }
      if (!words.length) return { ok: true, text: "" };
      if (words[0] !== "vaulted") {
        return { ok: false, text: `Only vaulted commands work here. Try: vaulted ${words[0] === "help" ? "--help" : "accounts"}` };
      }
      const code = await run(words.slice(1), { fetchImpl: api, env: { VM_TOKEN: "practice" }, now: now(), out: print, err: print });
      return { ok: code === 0, text: lines.join("\n") };
    },
  };
}
