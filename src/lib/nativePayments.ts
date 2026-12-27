import { registerPlugin } from "@capacitor/core";
import type { WaitingPayment } from "@/utils/paymentInbox";

/**
 * Payments noted while the app was closed: by the "Record card payment"
 * shortcut on iPhone, by the quick note window on Android. Native side:
 * `ios/App/App/AppActions.swift` and `android/.../PaymentQueue.java` (keep them
 * in step).
 */
interface VaultedPaymentsPlugin {
  list(): Promise<{ payments: WaitingPayment[] }>;
  remove(options: { id: string }): Promise<void>;
}

export const VaultedPayments =
  registerPlugin<VaultedPaymentsPlugin>("VaultedPayments");
