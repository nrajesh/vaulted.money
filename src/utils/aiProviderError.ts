import type { TFunction } from "i18next";

/**
 * Why an AI provider refused a request, in the terms a person can act on.
 * "credit" covers an account with no money on it (Anthropic answers 400 with
 * "credit balance is too low", OpenAI 429 "insufficient_quota").
 */
export type AiFailureKind =
  "credit" | "key" | "rate" | "model" | "server" | "other";

/** An AI provider answered with an error status. */
export class AiProviderError extends Error {
  readonly providerName: string;
  readonly status: number;
  readonly kind: AiFailureKind;
  /** The provider's own explanation, when its answer carried one. */
  readonly reason: string;

  constructor(
    providerName: string,
    status: number,
    kind: AiFailureKind,
    reason: string,
  ) {
    super(
      `${providerName} Error: ${status}${reason ? ` - ${reason}` : ""}`.trim(),
    );
    this.name = "AiProviderError";
    this.providerName = providerName;
    this.status = status;
    this.kind = kind;
    this.reason = reason;
  }
}

/** Picks the message out of the error bodies the providers send. */
const reasonFromBody = (body: string): string => {
  try {
    const data = JSON.parse(body) as Record<string, unknown>;
    const error = data.error;
    if (typeof error === "string") return error;
    if (error && typeof error === "object") {
      const message = (error as Record<string, unknown>).message;
      if (typeof message === "string") return message;
    }
    if (typeof data.message === "string") return data.message;
    if (typeof data.detail === "string") return data.detail;
  } catch {
    // Not JSON: fall back to the text itself.
  }
  return body.trim().slice(0, 300);
};

export const classifyAiFailure = (
  status: number,
  reason: string,
): AiFailureKind => {
  const text = reason.toLowerCase();
  if (
    status === 402 ||
    /credit|balance|billing|quota|insufficient|payment|top up/.test(text)
  ) {
    return "credit";
  }
  if (
    status === 401 ||
    status === 403 ||
    /api key|api_key|x-api-key/.test(text)
  ) {
    return "key";
  }
  if (status === 429) return "rate";
  if (status === 404 || /model/.test(text)) return "model";
  if (status >= 500) return "server";
  return "other";
};

/**
 * Turns a failed provider response into an AiProviderError carrying the
 * provider's reason. statusText is empty over HTTP/2, so the body is the
 * only place the reason can be found.
 */
export const providerError = async (
  providerName: string,
  response: Response,
): Promise<AiProviderError> => {
  let body = "";
  try {
    body = await response.text();
  } catch {
    // An answer with no readable body still has a status.
  }
  const reason = reasonFromBody(body) || response.statusText || "";
  return new AiProviderError(
    providerName,
    response.status,
    classifyAiFailure(response.status, reason),
    reason,
  );
};

/**
 * A sentence for a toast saying why an AI request failed and what to do,
 * with the provider's own words after it when there are any.
 */
/**
 * The provider error behind an error, if any: callers re-throw with the
 * original kept as `cause`.
 */
export const findAiProviderError = (
  error: unknown,
): AiProviderError | undefined => {
  let current: unknown = error;
  for (let depth = 0; current && depth < 5; depth += 1) {
    if (current instanceof AiProviderError) return current;
    current = (current as { cause?: unknown }).cause;
  }
  return undefined;
};

export const describeAiError = (thrown: unknown, t: TFunction): string => {
  const error = findAiProviderError(thrown) ?? thrown;
  if (!(error instanceof AiProviderError)) {
    const message = error instanceof Error ? error.message : "";
    if (/failed to fetch|network|load failed/i.test(message)) {
      return t("aiErrors.network", {
        defaultValue: "No connection to the AI provider.",
      });
    }
    return message;
  }
  const name = error.providerName;
  // Short and plain; the provider's own words only when the kind is unknown.
  switch (error.kind) {
    case "credit":
      return t("aiErrors.credit", {
        name,
        defaultValue: "No credit left with {{name}}. Top up and try again.",
      });
    case "key":
      return t("aiErrors.key", {
        name,
        defaultValue: "{{name}} rejected the API key.",
      });
    case "rate":
      return t("aiErrors.rate", {
        name,
        defaultValue: "{{name}} is busy. Try again in a minute.",
      });
    case "model":
      return t("aiErrors.model", {
        name,
        defaultValue: "{{name}} does not offer the chosen model.",
      });
    case "server":
      return t("aiErrors.server", {
        name,
        defaultValue: "{{name}} is having problems. Try again later.",
      });
    default:
      return t("aiErrors.other", {
        name,
        reason: error.reason || error.status,
        defaultValue: "{{name}} error: {{reason}}",
      });
  }
};
