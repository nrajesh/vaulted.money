import * as React from "react";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useContinuitySyncStatus } from "@/hooks/useContinuitySync";

export interface BackupImportChoices {
  reset: boolean;
  removeUnused: boolean;
}

interface ImportBackupDialogProps {
  ledgerCount: number;
  /** Whether the file holds whole ledgers that can replace everything. */
  canReset: boolean;
  versionMismatch: boolean;
  onCancel: () => void;
  onImport: (choices: BackupImportChoices) => void;
}

/**
 * The one window of a backup import: a line saying what will happen and two
 * one-line choices, both off. Mounted only while a file waits, so every file
 * starts from the safe choices.
 */
export function ImportBackupDialog({
  ledgerCount,
  canReset,
  versionMismatch,
  onCancel,
  onImport,
}: ImportBackupDialogProps) {
  const { t } = useTranslation();
  const syncing = useContinuitySyncStatus().state !== "off";
  const [reset, setReset] = React.useState(false);
  const [removeUnused, setRemoveUnused] = React.useState(false);

  const choice = (
    label: string,
    checked: boolean,
    onChange: (value: boolean) => void,
  ) => (
    <label className="flex min-h-8 items-center gap-2 text-sm">
      <Checkbox
        checked={checked}
        onCheckedChange={(value) => onChange(value === true)}
      />
      {label}
    </label>
  );

  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="w-[calc(100%-1rem)] max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle>
            {t("importOptions.title", { defaultValue: "Import backup" })}
          </DialogTitle>
          <DialogDescription>
            {reset
              ? syncing
                ? t("importOptions.replacesEverywhere", {
                    defaultValue:
                      "Replaces all current data, here and on the devices you sync with. A copy is kept in your sync folder.",
                  })
                : t("importOptions.replacesAll", {
                    defaultValue: "Replaces all current data.",
                  })
              : t("importOptions.adds", {
                  count: ledgerCount,
                  defaultValue: "Adds {{count}} ledgers. Yours stay.",
                })}
          </DialogDescription>
        </DialogHeader>
        {versionMismatch && (
          <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
            {t("importOptions.otherVersion", {
              defaultValue: "Made by another app version.",
            })}
          </p>
        )}
        <div className="grid gap-2">
          {canReset &&
            choice(
              t("importOptions.reset", { defaultValue: "Reset current data" }),
              reset,
              setReset,
            )}
          {choice(
            t("importOptions.removeUnused", {
              defaultValue: "Remove unused payees & categories",
            }),
            removeUnused,
            setRemoveUnused,
          )}
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onCancel}>
            {t("csvImport.actions.cancel", { defaultValue: "Cancel" })}
          </Button>
          <Button
            variant={reset ? "destructive" : "default"}
            onClick={() => onImport({ reset, removeUnused })}
          >
            {t("importOptions.import", { defaultValue: "Import" })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
