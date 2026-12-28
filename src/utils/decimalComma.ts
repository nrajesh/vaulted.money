/**
 * Lets people type a decimal comma in every number field.
 *
 * Phones take the keypad's decimal key from the phone's region, so a European
 * phone may offer only a comma. The browser takes the mark it accepts from the
 * page's language, so on an English page it silently drops that comma and 4,5
 * becomes 45. Here a typed comma is written as the dot the field does accept.
 *
 * Money has no third decimal, so a third digit straight after "1,23" means the
 * comma was grouping thousands and "1,234" becomes 1234. Finer fields, such as
 * exchange rates (step 0.0001), keep all their decimals.
 *
 * Listens on the whole document, so new number fields need nothing extra.
 * Returns a function that stops listening.
 */
export function acceptDecimalComma(target: Document): () => void {
  // The field a comma was just typed in, and the digits typed since. Anything
  // but another digit clears it, so an amount typed afresh is never regrouped.
  let typed: { input: HTMLInputElement; digits: number } | null = null;
  // Our own edits send the same events again; those are left alone.
  let writing = false;

  const numberField = (event: Event) =>
    event.target instanceof HTMLInputElement && event.target.type === "number"
      ? event.target
      : null;

  // execCommand is the only way to type into a number field at the caret (it
  // has no selection API), and it keeps undo and the form's own events.
  const write = (text: string, replaceAll = false) => {
    writing = true;
    try {
      if (replaceAll) target.execCommand("selectAll");
      return target.execCommand("insertText", false, text);
    } finally {
      writing = false;
    }
  };

  const typeComma = (event: Event, input: HTMLInputElement) => {
    if (!write(".")) return;
    event.preventDefault();
    typed = { input, digits: 0 };
  };

  // iPhones report the comma only here: by `beforeinput` it is already blank.
  const onKeyDown = (event: KeyboardEvent) => {
    const input = numberField(event);
    if (!input || writing) return;
    if (event.key === ",") {
      if (!event.ctrlKey && !event.metaKey && !event.altKey)
        typeComma(event, input);
    } else if (!/^(\d|Shift|Unidentified)$/.test(event.key)) {
      typed = null;
    }
  };

  // Android keyboards report the comma only here.
  const onBeforeInput = (event: InputEvent) => {
    const input = numberField(event);
    if (!input || writing) return;
    if (event.data === ",") {
      typeComma(event, input);
      return;
    }
    if (!typed || typed.input !== input || !/^\d$/.test(event.data ?? "")) {
      typed = null;
      return;
    }
    typed.digits += 1;
    if (typed.digits < 3) return;
    typed = null;
    const keepsDecimals = Number(input.step) > 0 && Number(input.step) < 0.01;
    if (keepsDecimals || !/^-?[1-9]\d*\.\d\d$/.test(input.value)) return;
    if (write(input.value.replace(".", "") + event.data, true))
      event.preventDefault();
  };

  const forget = () => {
    typed = null;
  };

  target.addEventListener("keydown", onKeyDown, true);
  target.addEventListener("beforeinput", onBeforeInput, true);
  target.addEventListener("pointerdown", forget, true);
  target.addEventListener("focusin", forget, true);
  return () => {
    target.removeEventListener("keydown", onKeyDown, true);
    target.removeEventListener("beforeinput", onBeforeInput, true);
    target.removeEventListener("pointerdown", forget, true);
    target.removeEventListener("focusin", forget, true);
  };
}
