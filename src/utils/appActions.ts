/**
 * What the app icon's shortcuts and Siri ask for. The native side hands these
 * over as `vaultedmoney://` addresses inside the app; no URL scheme is
 * registered, so other apps cannot send them. Nothing is saved from here: the
 * person checks the form and saves it.
 */
export interface TransactionDraft {
  amount?: number;
  payee?: string;
  account?: string;
}

export type AppAction =
  | { type: "add-transaction"; draft: TransactionDraft }
  | { type: "add-account" }
  | { type: "search" };

export const parseAppAction = (address: string): AppAction | null => {
  const match = /^vaultedmoney:\/\/([a-z-]+)(?:\?(.*))?$/.exec(address);
  if (!match) return null;
  const [, name, query] = match;
  if (name === "add-account" || name === "search") return { type: name };
  if (name !== "add-transaction") return null;
  const params = new URLSearchParams(query);
  const amount = Math.abs(Number(params.get("amount")));
  const payee = params.get("payee")?.trim();
  const account = params.get("account")?.trim();
  return {
    type: "add-transaction",
    draft: {
      ...(amount > 0 && Number.isFinite(amount) ? { amount } : {}),
      ...(payee ? { payee } : {}),
      ...(account ? { account } : {}),
    },
  };
};
