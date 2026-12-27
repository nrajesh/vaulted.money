import * as React from "react";
import { useTranslation } from "react-i18next";
import { CloudUpload } from "lucide-react";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { continuitySync } from "@/utils/continuitySync";

/** "Sync now" in the More menu, only while sync is turned on. */
export const SyncNowItem = ({ className }: { className?: string }) => {
  const { t, i18n } = useTranslation();
  const status = React.useSyncExternalStore(
    (listener) => continuitySync.subscribe(listener),
    continuitySync.getStatus,
  );
  if (status.state === "off") return null;
  const last = status.state === "idle" ? status.lastSyncedAt : null;
  return (
    <DropdownMenuItem
      className={className}
      disabled={status.state === "syncing"}
      onSelect={() => void continuitySync.syncNow()}
    >
      <CloudUpload className="h-4 w-4" aria-hidden="true" />
      <span className="flex flex-col">
        {t("housekeeping.syncNow", { defaultValue: "Sync now" })}
        {last && (
          <span className="text-xs font-normal text-muted-foreground">
            {t("housekeeping.lastSynced", {
              time: new Intl.DateTimeFormat(i18n.language, {
                dateStyle: "medium",
                timeStyle: "short",
              }).format(last),
              defaultValue: "Last synced {{time}}",
            })}
          </span>
        )}
      </span>
    </DropdownMenuItem>
  );
};
