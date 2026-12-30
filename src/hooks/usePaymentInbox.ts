import { useCallback, useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { VaultedPayments } from "@/lib/nativePayments";
import {
  keepSeparate,
  mergeRepeats,
  type WaitingPayment,
} from "@/utils/paymentInbox";

/** Card payments waiting to be checked. Only the phone apps collect them. */
export const usePaymentInbox = () => {
  const [payments, setPayments] = useState<WaitingPayment[]>([]);

  useEffect(() => {
    if (!["ios", "android"].includes(Capacitor.getPlatform())) return;
    const load = () => {
      VaultedPayments.list()
        .then((result) => setPayments(mergeRepeats(result.payments)))
        .catch(() => undefined);
    };
    load();
    // A payment can be noted while the app sits in the background.
    const listening = App.addListener("appStateChange", ({ isActive }) => {
      if (isActive) load();
    });
    return () => {
      void listening.then((handle) => handle.remove());
    };
  }, []);

  const remove = useCallback(
    async (id: string) => {
      const repeats = payments.find((p) => p.id === id)?.repeats ?? [];
      for (const each of [id, ...repeats])
        await VaultedPayments.remove({ id: each });
      setPayments((current) => current.filter((p) => p.id !== id));
    },
    [payments],
  );

  /** The notes shown as one were payments of their own: show each. */
  const split = useCallback(async (payment: WaitingPayment) => {
    keepSeparate([payment.id, ...(payment.repeats ?? [])]);
    const result = await VaultedPayments.list();
    setPayments(mergeRepeats(result.payments));
  }, []);

  return { payments, remove, split };
};
