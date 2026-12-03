import {
  aiApiKeySecret,
  getSecret,
  removeSecret,
  setSecret,
} from "@/lib/secureSecrets";

/*
 * AI keys, by provider id. These three functions keep their names and meaning;
 * the storage behind them is `src/lib/secureSecrets.ts`.
 */

export function readAiApiKeyFromStorage(providerId: string): string {
  return getSecret(aiApiKeySecret(providerId));
}

export function writeAiApiKeyToStorage(providerId: string, apiKey: string) {
  setSecret(aiApiKeySecret(providerId), apiKey);
}

export function removeAiApiKeyFromStorage(providerId: string) {
  removeSecret(aiApiKeySecret(providerId));
}
