import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import ConfirmationDialog from "@/components/dialogs/ConfirmationDialog";
import { Button } from "@/components/ui/button";
import { useDataProvider } from "@/context/DataProviderContext";
import { useContinueWithoutCopy } from "@/hooks/useContinueWithoutCopy";
import { formatDisplayDate } from "@/utils/dateFormat";
import {
  restoreSafetyBackup,
  SafetyBackupFailedError,
} from "@/utils/safetyBackup";
import { showError, showSuccess } from "@/utils/toast";

/**
 * Shown on the empty ledgers screen: brings back what "Reset All Data" removed,
 * from the safety copy it kept.
 */
const RestoreAfterReset = ({ onRestored }: { onRestored: () => void }) => {
  const { t, i18n } = useTranslation();
  const dataProvider = useDataProvider();
  const { runRequired, continueWithoutCopyDialog } = useContinueWithoutCopy();
  const [isConfirming, setIsConfirming] = React.useState(false);

  const { data: copy } = useQuery({
    queryKey: ["resetSafetyCopy"],
    queryFn: async () =>
      (await dataProvider.listSafetyBackups()).find(
        (c) => c.reason === "reset" && c.ledger_count > 0,
      ) ?? null,
    // A reset happens on another screen, so never trust a cached answer.
    gcTime: 0,
  });

  const restore = () =>
    runRequired(async (options) => {
      try {
        await restoreSafetyBackup(dataProvider, copy!.id, options);
      } catch (error) {
        if (error instanceof SafetyBackupFailedError) throw error;
        console.error("Restoring after a reset failed", error);
        showError(
          t("safetyBackups.restoreFailed", {
            defaultValue: "Couldn't restore the safety copy.",
          }),
        );
        return;
      }
      showSuccess(
        t("safetyBackups.restored", { defaultValue: "Safety copy restored." }),
      );
      onRestored();
    });

  if (!copy) return null;

  return (
    <div className="space-y-2 rounded-2xl border bg-card p-4 text-center">
      <p className="text-sm text-muted-foreground break-words">
        {t("resetSafety.found", {
          date: formatDisplayDate(copy.created_at, i18n.language),
          defaultValue:
            "Your data was reset. A safety copy from {{date}} is kept on this device.",
        })}
      </p>
      <Button
        className="h-auto whitespace-normal"
        onClick={() => setIsConfirming(true)}
      >
        {t("resetSafety.restore", { defaultValue: "Restore what you had" })}
      </Button>
      <ConfirmationDialog
        isOpen={isConfirming}
        onOpenChange={setIsConfirming}
        onConfirm={() => void restore()}
        title={t("resetSafety.confirmTitle", {
          defaultValue: "Restore what you had?",
        })}
        description={t("resetSafety.confirmBody", {
          defaultValue:
            "The ledgers from before the reset come back. Scheduled backups need setting up again.",
        })}
        confirmText={t("resetSafety.confirm", { defaultValue: "Restore" })}
      />
      {continueWithoutCopyDialog}
    </div>
  );
};

export default RestoreAfterReset;
