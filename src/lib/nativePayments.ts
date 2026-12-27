import { registerPlugin } from "@capacitor/core";
import type { WaitingPayment } from "@/utils/paymentInbox";

/**
 * Card payments the "Record card payment" shortcut noted while the app was
 * closed. Native side: `ios/App/App/AppActions.swift` (keep the two in step).
 */
interface VaultedPaymentsPlugin {
  list(): Promise<{ payments: WaitingPayment[] }>;
  remove(options: { id: string }): Promise<void>;
}

export const VaultedPayments =
  registerPlugin<VaultedPaymentsPlugin>("VaultedPayments");
