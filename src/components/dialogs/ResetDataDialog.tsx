import * as React from "react";
import { useTranslation } from "react-i18next";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

/**
 * Confirmation for "Reset All Data". A safety copy is kept unless the person
 * chooses to erase everything, and a backup file can be saved first.
 */
const ResetDataDialog = ({
  isOpen,
  onOpenChange,
  onConfirm,
  onSaveBackup,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onConfirm: (keepSafetyCopy: boolean) => void;
  onSaveBackup: () => void;
}) => {
  const { t } = useTranslation();
  const [keep, setKeep] = React.useState(true);

  React.useEffect(() => {
    if (!isOpen) setKeep(true);
  }, [isOpen]);

  return (
    <AlertDialog open={isOpen} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t("dataManagement.reset.confirmTitle", {
              defaultValue: "Are you sure you want to reset all data?",
            })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t("resetSafety.body", {
              defaultValue:
                "All ledgers and everything in them will be removed from this device.",
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="flex items-start gap-3">
          <Checkbox
            id="reset-keep-copy"
            checked={keep}
            onCheckedChange={(checked) => setKeep(checked === true)}
          />
          <Label htmlFor="reset-keep-copy" className="leading-snug">
            {t("resetSafety.keep", {
              defaultValue: "Keep a safety copy on this device",
            })}
          </Label>
        </div>
        <p className="text-sm text-muted-foreground">
          {keep
            ? t("resetSafety.kept", {
                defaultValue: "You can restore it from the ledgers screen.",
              })
            : t("resetSafety.erased", {
                defaultValue:
                  "This removes the safety copies too. It can't be undone without a backup file.",
              })}
        </p>
        <Button
          variant="outline"
          className="h-auto whitespace-normal"
          onClick={onSaveBackup}
        >
          {t("resetSafety.saveFile", {
            defaultValue: "Save a backup file first",
          })}
        </Button>
        <AlertDialogFooter>
          <AlertDialogCancel>
            {t("dialogs.common.cancel", { defaultValue: "Cancel" })}
          </AlertDialogCancel>
          <Button
            variant="destructive"
            onClick={() => {
              onConfirm(keep);
              onOpenChange(false);
            }}
          >
            {t("dataManagement.reset.confirmButton", {
              defaultValue: "Reset Data",
            })}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default ResetDataDialog;
