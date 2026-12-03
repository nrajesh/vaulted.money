import { useCallback, useSyncExternalStore } from "react";
import {
  hasAiConsent,
  subscribeAiConsentChanges,
  type ConsentProvider,
} from "@/utils/aiConsent";

/**
 * Whether sending to this provider's address is allowed right now. Updates by
 * itself when the permission is granted or withdrawn anywhere in the app, so a
 * card never shows "Allowed" after the person has taken it back.
 */
export const useAiConsentGranted = (provider: ConsentProvider): boolean => {
  const { id, name, baseUrl } = provider;
  const getSnapshot = useCallback(
    () => hasAiConsent({ id, name, baseUrl }),
    [id, name, baseUrl],
  );
  return useSyncExternalStore(
    subscribeAiConsentChanges,
    getSnapshot,
    () => false,
  );
};
