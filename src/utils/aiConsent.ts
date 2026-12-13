import type { AIProvider } from "@/types/dataProvider";

/**
 * One-time permission before anything goes to a third-party AI provider
 * (App Review 5.1.1(i) and 5.1.2(i): say what is sent, say who gets it, and
 * ask first).
 *
 * The permission belongs to a *destination*: the address the data would reach
 * (scheme, host and port). It does not depend on the name or id of the
 * provider, so a draft provider that is not saved yet can be asked about, and
 * pointing an existing provider at a different service asks again.
 *
 * It covers everything the app can send there: the API key and a short test
 * message (connection test, model list) and payee, category and sub-category
 * names (category suggestions). Remembered per device in localStorage
 * (guarded; if storage is blocked the answer holds for this session only).
 * Answers saved by older versions used a different key format, so they are
 * ignored and the question is asked once more with the fuller wording.
 */
const STORAGE_KEY = "vm.aiConsent";

export class AiConsentDeclinedError extends Error {
  constructor() {
    super("Sending data to the AI provider was not allowed.");
    this.name = "AiConsentDeclinedError";
  }
}

export const isAiConsentDeclined = (error: unknown) =>
  error instanceof AiConsentDeclinedError;

export type ConsentProvider = Pick<AIProvider, "id" | "name" | "baseUrl"> & {
  /** Only used to word the question: a custom address gets an extra warning. */
  type?: AIProvider["type"];
};

/** The address the data would reach, e.g. "https://api.openai.com". */
const consentKey = (provider: ConsentProvider) => {
  const raw = (provider.baseUrl ?? "").trim();
  try {
    return new URL(raw).origin.toLowerCase();
  } catch {
    return raw.toLowerCase();
  }
};

const changeListeners = new Set<() => void>();
const notifyChanged = () => changeListeners.forEach((listener) => listener());

/** Tells a screen when any permission is granted or withdrawn. */
export const subscribeAiConsentChanges = (listener: () => void) => {
  changeListeners.add(listener);
  // Another window (the desktop app can open two) may change the answer.
  window.addEventListener("storage", listener);
  return () => {
    changeListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
};

const readGranted = (): string[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

/**
 * Answers that could not be saved (storage blocked or full). They hold for
 * this session only, so an "Allow" the person just gave still counts for the
 * request it was given for, and they are asked again after a restart.
 */
const unsavedGrants = new Set<string>();

const writeGranted = (keys: string[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(keys));
  } catch {
    // Not remembered beyond this session.
    unsavedGrants.clear();
    keys.forEach((key) => unsavedGrants.add(key));
  }
  notifyChanged();
};

/**
 * The name shown in the consent dialog, with the address it will reach, so a
 * provider whose address was changed (for example by a restored file) cannot
 * pass as the service its name suggests: "OpenAI (api.openai.com)".
 */
export const consentDestination = (provider: ConsentProvider) => {
  let host: string;
  try {
    host = new URL(provider.baseUrl ?? "").host;
  } catch {
    host = provider.baseUrl ?? "";
  }
  return host ? `${provider.name} (${host})` : provider.name;
};

export const hasAiConsent = (provider: ConsentProvider) => {
  const key = consentKey(provider);
  return readGranted().includes(key) || unsavedGrants.has(key);
};

/** Forgets every answer (used when the AI features switch is turned off). */
export const clearAiConsent = () => {
  unsavedGrants.clear();
  writeGranted([]);
};

/** Takes back the permission for this provider's address. */
export const revokeAiConsent = (provider: ConsentProvider) => {
  const key = consentKey(provider);
  unsavedGrants.delete(key);
  writeGranted(readGranted().filter((granted) => granted !== key));
};

export interface PendingAiConsent {
  /** "Name (host)", the receiver as shown in the question. */
  providerName: string;
  /** True for an address the person typed in, which could be any computer. */
  custom: boolean;
  /** How many payee names this run would send, when known. */
  payeeCount?: number;
  /**
   * Set when bills would be read (spec 036): their text, amounts and dates
   * included, goes out. Asked every time, even with permission given.
   */
  billCount?: number;
  answer: (allowed: boolean) => void;
}

let pending: PendingAiConsent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

export const subscribeAiConsent = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const getPendingAiConsent = () => pending;

/**
 * Resolves true when sending is allowed: immediately if already granted for
 * this provider, otherwise after the person answers the dialog
 * (`AiConsentDialog`, mounted at the app root).
 */
export const requestAiConsent = (
  provider: ConsentProvider,
  payeeCount?: number,
  options: { billCount?: number } = {},
): Promise<boolean> => {
  const { billCount } = options;
  // Bill text holds amounts, dates and account numbers, which the standing
  // permission says are never sent, so reading bills is asked each time.
  if (!billCount && hasAiConsent(provider)) return Promise.resolve(true);
  // A second request while one is open shares the same answer.
  if (pending) {
    const previous = pending;
    return new Promise((resolve) => {
      const previousAnswer = previous.answer;
      previous.answer = (allowed) => {
        previousAnswer(allowed);
        resolve(allowed);
      };
    });
  }
  return new Promise((resolve) => {
    let answered = false;
    pending = {
      providerName: consentDestination(provider),
      custom: provider.type === "CUSTOM",
      payeeCount,
      billCount,
      answer: (allowed) => {
        // The dialog's button and its close event can both answer.
        if (answered) return;
        answered = true;
        if (allowed && !hasAiConsent(provider)) {
          writeGranted([
            ...new Set([
              ...readGranted(),
              ...unsavedGrants,
              consentKey(provider),
            ]),
          ]);
        }
        pending = null;
        notify();
        resolve(allowed);
      },
    };
    notify();
  });
};

/** Throws AiConsentDeclinedError unless sending to this provider is allowed. */
export const ensureAiConsent = async (provider: ConsentProvider) => {
  if (!(await requestAiConsent(provider))) throw new AiConsentDeclinedError();
};
