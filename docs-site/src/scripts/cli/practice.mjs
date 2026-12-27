/** The practice session: the real tool from cli/vaulted.mjs and the app's real API, on made-up books. */
import { run } from "../../../../cli/vaulted.mjs";
import { practiceApi, readPracticeFile, writePracticeFile } from "../../data/practiceBooks.mjs";
import { splitWords } from "./commands.mjs";

export function createPractice({ now = () => new Date() } = {}) {
  let api = practiceApi(now());
  return {
    reset() {
      api = practiceApi(now());
    },
    /**
     * Runs one line. Resolves to what a terminal would show and whether it worked.
     * `ask(question, shownSoFar)` resolves to what was typed; without it the
     * suggested answer is given, and shown, as the "Try it" examples have nowhere to type.
     */
    async run(line, { ask } = {}) {
      let lines = [];
      const print = (text) => lines.push(text);
      const answerQuestion = async (question, suggested) => {
        if (!ask) {
          print(`${question} ${suggested}`);
          return suggested;
        }
        const shown = lines.join("\n");
        lines = [];
        return ask(question, shown);
      };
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
      const fetchImpl = await api;
      const code = await run(words.slice(1), { fetchImpl, env: { VM_TOKEN: "practice" }, now: now(), readFile: readPracticeFile, writeFile: writePracticeFile, out: print, err: print, ask: answerQuestion });
      return { ok: code === 0, text: lines.join("\n") };
    },
  };
}
