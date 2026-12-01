import * as React from "react";
import { useTranslation } from "react-i18next";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  findLikelyDuplicates,
  type DuplicateCandidate,
} from "@/utils/likelyDuplicates";

type Choice = "skip" | "all" | "cancel";

/**
 * Asks before rows that look already recorded are imported again. Render
 * `duplicateDialog` once on the screen that imports.
 */
export const useDuplicateImportCheck = () => {
  const { t } = useTranslation();
  const [question, setQuestion] = React.useState<{
    count: number;
    total: number;
    answer: (choice: Choice) => void;
  } | null>(null);

  /**
   * The rows to import, or null when the person cancels. `candidates` holds
   * what each row would be stored as, in the same order; null for a row that
   * cannot be read.
   */
  const check = React.useCallback(
    async <T,>(
      rows: T[],
      candidates: (DuplicateCandidate | null)[],
      existing: DuplicateCandidate[],
    ): Promise<T[] | null> => {
      const readable = candidates.flatMap((c, index) =>
        c ? [{ candidate: c, index }] : [],
      );
      const duplicates = new Set(
        [
          ...findLikelyDuplicates(
            readable.map((r) => r.candidate),
            existing,
          ),
        ].map((position) => readable[position].index),
      );
      if (duplicates.size === 0) return rows;
      const choice = await new Promise<Choice>((answer) =>
        setQuestion({ count: duplicates.size, total: rows.length, answer }),
      );
      setQuestion(null);
      if (choice === "cancel") return null;
      return choice === "all"
        ? rows
        : rows.filter((_, index) => !duplicates.has(index));
    },
    [],
  );

  const duplicateDialog = (
    <AlertDialog
      open={question !== null}
      onOpenChange={(open) => {
        if (!open) question?.answer("cancel");
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t("importDuplicates.title", {
              defaultValue: "Some rows are already here",
            })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t("importDuplicates.body", {
              count: question?.count ?? 0,
              total: question?.total ?? 0,
              defaultValue:
                "Rows that match a transaction in this ledger: {{count}} of {{total}}. They have the same date, account, payee and amount.",
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2">
          <Button variant="ghost" onClick={() => question?.answer("cancel")}>
            {t("importDuplicates.cancel", { defaultValue: "Cancel" })}
          </Button>
          <Button variant="outline" onClick={() => question?.answer("all")}>
            {t("importDuplicates.all", { defaultValue: "Import all" })}
          </Button>
          <Button onClick={() => question?.answer("skip")}>
            {t("importDuplicates.skip", { defaultValue: "Skip those" })}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  return { check, duplicateDialog };
};
