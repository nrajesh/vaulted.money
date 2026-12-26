import {
  LockedPdfError,
  forgetPdfPasswords,
  passwordFor,
} from "@/utils/attachments/pdfPassword";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Loader2, ScanLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDataProvider } from "@/context/DataProviderContext";
import { useLedger } from "@/contexts/LedgerContext";
import {
  convertAttachment,
  type ConvertedAttachment,
} from "@/utils/attachments/convertAttachment";
import { AttachmentTooLargeError } from "@/utils/attachments/errors";
import { formatBytes } from "@/utils/attachments/formatBytes";
import {
  extractBillFields,
  type BillFields,
} from "@/utils/billScan/extractBillFields";
import { readBillText } from "@/utils/billScan/readBillText";
import { formatDisplayDate } from "@/utils/dateFormat";
import { InfoTip } from "./InfoTip";

const ACCEPT = "image/*,application/pdf,.pdf,.heic,.heif";

export interface ScanResult {
  fields: BillFields;
  file: ConvertedAttachment;
  /** The transaction this same file is already attached to, if any. */
  alreadyAttachedTo?: { vendor: string; date: string };
}

/** Month first only where the app's locale writes dates that way. */
const dateOrder = (): "DMY" | "MDY" =>
  /^en-(US|PH)|^en$/.test(navigator.language) ? "MDY" : "DMY";

/**
 * "Scan bill" in a new transaction (spec 036): reads the bill on the device,
 * fills in what it found and attaches the file. It never saves; the person
 * checks and saves as usual.
 */
export const ScanBillButton = ({
  payees,
  onScanned,
}: {
  payees: string[];
  onScanned: (result: ScanResult) => void;
}) => {
  const { t, i18n } = useTranslation();
  const dataProvider = useDataProvider();
  const { activeLedger } = useLedger();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState("");
  // A scan still reading when the dialog closes is dropped, so it can never
  // fill in (or attach its bill to) the next transaction.
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const scan = async (picked: File) => {
    setBusy(true);
    setError(null);
    setDone("");
    try {
      const password = await passwordFor(picked);
      forgetPdfPasswords();
      const [file, text] = await Promise.all([
        convertAttachment(picked, password),
        readBillText(picked, {
          appLanguage: i18n.language,
          password,
        }).catch(() => ""),
      ]);
      const fields = extractBillFields(text, {
        dateOrder: dateOrder(),
        payees,
      });
      // The same file twice is a duplicate; the same date, payee and amount
      // is not (repeat purchases are real), so only the hash is checked.
      let alreadyAttachedTo: ScanResult["alreadyAttachedTo"];
      if (activeLedger) {
        const [same] = await dataProvider.findAttachmentsByHash(
          activeLedger.id,
          file.sha256,
        );
        const transaction =
          same && (await dataProvider.getTransactionById(same.transaction_id));
        if (transaction) {
          alreadyAttachedTo = {
            vendor: transaction.vendor,
            date: formatDisplayDate(transaction.date, i18n.language),
          };
        }
      }
      if (!alive.current) return;
      onScanned({ fields, file, alreadyAttachedTo });
      const filled = (["date", "amount", "payee"] as const).filter(
        (name) => fields[name],
      );
      setDone(
        filled.length
          ? t("billScan.complete", {
              fields: filled
                .map((name) =>
                  t(`billScan.field.${name}`, { defaultValue: name }),
                )
                .join(", "),
              defaultValue: "Scan complete. Filled in: {{fields}}.",
            })
          : t("billScan.completeNothing", {
              defaultValue:
                "Scan complete. The bill is attached, but nothing could be read from it.",
            }),
      );
    } catch (caught) {
      if (!alive.current || caught instanceof LockedPdfError) return;
      setError(
        caught instanceof AttachmentTooLargeError
          ? t("attachments.errors.tooLarge", {
              size: formatBytes(picked.size),
              defaultValue:
                "This file is {{size}}. Files up to 25 MB can be attached.",
            })
          : t("billScan.failed", {
              defaultValue: "This file could not be read.",
            }),
      );
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="outline"
          className="h-auto whitespace-normal"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          {busy ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <ScanLine className="mr-2 h-4 w-4" aria-hidden="true" />
          )}
          {busy
            ? t("billScan.reading", { defaultValue: "Reading the bill…" })
            : t("billScan.button", { defaultValue: "Scan bill" })}
        </Button>
        <InfoTip
          label={t("billScan.infoLabel", { defaultValue: "About scanning" })}
          text={t("billScan.info", {
            defaultValue:
              "Reads the date, total and payee on this device and attaches the bill. Check the fields before saving.",
          })}
        />
      </div>
      {/* Always present, so screen readers announce the text when it lands. */}
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {done}
      </p>
      {error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        className="hidden"
        onChange={(event) => {
          const picked = event.target.files?.[0];
          event.target.value = "";
          if (picked) void scan(picked);
        }}
      />
    </div>
  );
};
