import { DESKTOP_CHECKOUT_URL } from "@/utils/feedbackLinks";

/** Paid purchase channels: three app stores and Polar for the desktop app. */
export type StoreChannelKey =
  "appStore" | "playStore" | "microsoftStore" | "polar";

export interface StoreChannel {
  key: StoreChannelKey;
  label: string;
  url: string | null; // null while in Coming-Soon state
  active: boolean; // true once the listing is live
}

export const storeChannels: readonly StoreChannel[] = [
  {
    key: "appStore",
    label: "Apple App Store",
    url: "https://apps.apple.com/app/vaulted-money/id6837669703",
    active: true,
  },
  {
    key: "playStore",
    label: "Google Play Store",
    url: "https://play.google.com/store/apps/details?id=com.vaultedmoney.android",
    active: true,
  },
  {
    key: "microsoftStore",
    label: "Microsoft Store",
    url: "https://apps.microsoft.com/detail/9PHL3WTBL6C4",
    active: true,
  },
  {
    key: "polar",
    label: "Polar",
    url: DESKTOP_CHECKOUT_URL,
    active: true,
  },
] as const;

export function getStoreChannel(key: StoreChannelKey): StoreChannel {
  const found = storeChannels.find((c) => c.key === key);
  if (!found) throw new Error(`Unknown store channel: ${key}`);
  return found;
}
