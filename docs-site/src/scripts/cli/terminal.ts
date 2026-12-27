/** Wires up CliPractice.astro: the terminal, the command builder and the "Try it" buttons in the text. */
import { buildCommand, practiceCommands } from "./commands.mjs";

const root = document.querySelector<HTMLElement>("[data-cli]")!;
const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
const screen = find("[data-screen]");
const input = find<HTMLInputElement>("#cli-input");
const status = find("[data-status]");
/** The app's own code answers, so it loads separately: the page itself doesn't wait for it. */
const loading = import("./practice.mjs").then(({ createPractice }) => createPractice());
loading.catch(() => undefined); // told below, by the command that needs it
const runLine = async (line: string, options?: { ask: typeof ask }) => {
  try {
    return await (await loading).run(line, options);
  } catch {
    return { ok: false, text: "The practice terminal could not start. Reload the page to try again." };
  }
};

const history: string[] = [];
let place = 0;

/** One command at a time, in the order they were asked for. */
let queue: Promise<unknown> = Promise.resolve();
/** Set while a command waits for an answer. */
let answerQuestion: ((typed: string) => void) | null = null;
const inTurn = <T>(job: () => Promise<T>) => {
  // Starting anything else is a "no", or the question would hold up the queue.
  answerQuestion?.("");
  const result = queue.then(job);
  queue = result.catch(() => undefined);
  return result;
};

const print = (text: string, failed = false) => {
  const answer = document.createElement("pre");
  answer.textContent = text;
  answer.classList.toggle("failed", failed);
  screen.append(answer);
};

/** Shows the question in the terminal; the next line typed is the answer. */
const ask = (question: string, shown: string) =>
  new Promise<string>((resolve) => {
    if (shown) print(shown);
    const line = document.createElement("p");
    line.textContent = question;
    screen.append(line);
    screen.scrollTop = screen.scrollHeight;
    input.focus({ preventScroll: true });
    answerQuestion = (typed) => {
      answerQuestion = null;
      line.textContent = `${question} ${typed}`;
      resolve(typed);
    };
  });

const runInTerminal = (line: string) =>
  inTurn(async () => {
    const command = line.trim();
    if (!command) return;
    if (command === "clear") {
      screen.replaceChildren();
      return;
    }
    if (history.at(-1) !== command) history.push(command);
    place = history.length;
    const echo = document.createElement("p");
    echo.textContent = `$ ${command}`;
    screen.append(echo);
    const result = await runLine(command, { ask });
    print(result.text, !result.ok);
    // A long answer starts at its command, a short one ends at the bottom.
    screen.scrollTop = echo.offsetTop - screen.offsetTop;
  });

find("[data-prompt]").addEventListener("submit", (event) => {
  event.preventDefault();
  const line = input.value;
  input.value = "";
  if (answerQuestion) answerQuestion(line.trim());
  else void runInTerminal(line);
});

input.addEventListener("keydown", (event) => {
  if (event.isComposing || (event.key !== "ArrowUp" && event.key !== "ArrowDown") || !history.length) return;
  event.preventDefault();
  place = Math.min(Math.max(place + (event.key === "ArrowUp" ? -1 : 1), 0), history.length);
  input.value = history[place] ?? "";
  input.setSelectionRange(input.value.length, input.value.length);
});

for (const chip of root.querySelectorAll<HTMLButtonElement>("[data-run]")) {
  chip.addEventListener("click", () => void runInTerminal(chip.dataset.run ?? ""));
}

find("[data-reset]").addEventListener("click", () =>
  void inTurn(async () => {
    (await loading).reset();
    screen.replaceChildren();
    status.textContent = "The practice books are back to how they started.";
  }),
);

// The builder
const builder = find<HTMLFormElement>("[data-builder]");
const about = find<HTMLSelectElement>("[data-about]");
const taskMenus = [...root.querySelectorAll<HTMLSelectElement>("[data-task]")];
/** The action chosen for the thing chosen. */
const chosen = () => taskMenus.find((menu) => menu.dataset.task === about.value)!.value;
const shell = find<HTMLSelectElement>("[data-shell]");
const json = find<HTMLInputElement>("[data-json]");
const jsonChoice = find("[data-json-choice]");
const runBuilt = find("[data-run-built]");
const built = find("[data-built]");
const copy = find<HTMLButtonElement>("[data-copy]");

const fieldsOf = (command: string) => builder.querySelector<HTMLFieldSetElement>(`[data-fields="${command}"]`)!;
const compose = (forShell: string) => {
  const inputs = fieldsOf(chosen()).querySelectorAll<HTMLInputElement | HTMLSelectElement>("input, select");
  const values = Object.fromEntries(
    [...inputs].map((field) => [field.name, field instanceof HTMLInputElement && field.type === "checkbox" ? field.checked : field.value]),
  );
  return buildCommand(chosen(), values, { shell: forShell, json: json.checked });
};
const refresh = () => {
  for (const menu of taskMenus) menu.closest("label")!.hidden = menu.dataset.task !== about.value;
  for (const fields of builder.querySelectorAll<HTMLFieldSetElement>("[data-fields]")) {
    fields.hidden = fields.disabled = fields.dataset.fields !== chosen();
  }
  const { api, realOnly } = fieldsOf(chosen()).dataset;
  jsonChoice.hidden = api !== undefined; // `api` always prints JSON
  runBuilt.hidden = realOnly !== undefined;
  built.textContent = compose(shell.value);
};
if (/Win/.test(navigator.userAgent)) shell.value = "powershell";
builder.addEventListener("input", refresh);
refresh();

builder.addEventListener("submit", (event) => {
  event.preventDefault();
  if (runBuilt.hidden) return; // Enter in a field
  // The practice terminal reads quotes the macOS and Linux way.
  void runInTerminal(compose("posix")).then(() => screen.scrollIntoView({ block: "nearest" }));
});

copy.addEventListener("click", async () => {
  if (!builder.reportValidity()) return;
  try {
    await navigator.clipboard.writeText(built.textContent ?? "");
    copy.textContent = "Copied";
    status.textContent = "Command copied.";
  } catch {
    // No clipboard permission: select the text so it can be copied by hand.
    getSelection()?.selectAllChildren(built);
    copy.textContent = "Selected: copy it now";
  }
  setTimeout(() => (copy.textContent = "Copy"), 2000);
});

// "Try it" under each example the practice books can run
for (const block of document.querySelectorAll<HTMLElement>('.sl-markdown-content pre[data-language="bash"]')) {
  const commands = practiceCommands([...block.querySelectorAll(".ec-line")].map((line) => line.textContent?.replace(/\n$/, "")).join("\n"));
  if (!commands) continue;
  const holder = document.createElement("div");
  holder.className = "cli-try not-content";
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Try it on practice books";
  const answer = document.createElement("pre");
  answer.hidden = true;
  answer.tabIndex = 0;
  answer.setAttribute("role", "status");
  holder.append(button, answer);
  (block.closest(".expressive-code") ?? block).after(holder);
  button.addEventListener("click", () => {
    if (!answer.hidden) {
      answer.hidden = true;
      button.textContent = "Try it on practice books";
      return;
    }
    void inTurn(async () => {
      const parts: string[] = [];
      for (const command of commands) {
        const { text } = await runLine(command);
        parts.push(commands.length > 1 ? `$ ${command}\n${text}` : text);
      }
      answer.hidden = false;
      answer.textContent = parts.join("\n\n");
      button.textContent = "Hide the answer";
    });
  });
}

void runInTerminal("vaulted accounts");
input.value = "";
