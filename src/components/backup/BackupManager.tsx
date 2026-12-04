import { useEffect } from "react";
import { showSuccess, showError } from "@/utils/toast";
import type { BackupConfig } from "@/types/dataProvider";
import { useDataProvider } from "@/context/DataProviderContext";
import { generateBackupData } from "@/utils/backupUtils";
import { encryptData } from "@/utils/crypto";
import { writeSyncFile } from "@/utils/fs-adapter";
import { useTranslation } from "react-i18next";
import { secretsAvailable } from "@/lib/secureSecrets";

const BackupManager = () => {
  const { t } = useTranslation();
  const dataProvider = useDataProvider();

  useEffect(() => {
    const checkBackups = async () => {
      // While the secure store is loading or locked, a password reads as
      // empty. That means "not known yet", so do nothing rather than pause
      // a schedule whose password is fine.
      if (!secretsAvailable()) return;
      const now = new Date();
      const backups = await dataProvider.getDueBackupConfigs(now.toISOString());

      for (const backup of backups) {
        if (!backup.isActive || (!backup.directoryHandle && !backup.path))
          continue;

        // Scheduled backups are always encrypted. A plain schedule (created
        // before that rule) is paused rather than run.
        if (!backup.encrypted) {
          showError(
            t("backup.run.unencryptedPaused", {
              id: backup.id,
              defaultValue:
                "Scheduled backup {{id}} is not encrypted, so it was paused. Scheduled backups must be encrypted: delete it and create it again with a password.",
            }),
          );
          await dataProvider.updateBackupConfig(backup.id, {
            isActive: false,
          });
          continue;
        }

        // An encrypted schedule without its password (for example after a
        // restore from another device, which never carries the password) must
        // not fall back to writing an unencrypted backup. Pause it instead.
        if (!backup.passwordHash) {
          showError(
            t("backup.run.passwordMissing", {
              id: backup.id,
              defaultValue:
                "The password for encrypted backup {{id}} is not on this device. Backup paused: set the schedule up again to resume.",
            }),
          );
          await dataProvider.updateBackupConfig(backup.id, {
            isActive: false,
          });
          continue;
        }

        let isSuccess = false;
        try {
          console.log(`[BackupManager] Running backup for config ${backup.id}`);

          // 1. Generate Data
          const data = await generateBackupData(dataProvider);
          let content = JSON.stringify(data, null, 2);
          let filename = `backup_${backup.id.substring(0, 8)}_${now.toISOString().replace(/[:.]/g, "-")}.json`;

          // 2. Encrypt (always; checked above)
          content = await encryptData(content, backup.passwordHash);
          filename = filename.replace(".json", ".lock");

          // 3. Write to File System using Adapter
          const handleOrPath = backup.path || backup.directoryHandle;
          if (!handleOrPath) {
            console.warn(
              `[BackupManager] No valid target for config ${backup.id}`,
            );
            continue;
          }

          await writeSyncFile(handleOrPath, filename, content);

          isSuccess = true;
          showSuccess(
            t("backup.run.completed", {
              filename,
              defaultValue: "Scheduled backup completed ({{filename}})",
            }),
          );
        } catch (e: unknown) {
          console.error("[BackupManager] Backup failed:", e);
          const error = e as Error;

          if (error.name === "NotFoundError") {
            showError(
              t("backup.run.folderMissing", {
                id: backup.id,
                defaultValue:
                  "Backup folder not found for config {{id}}. Backup disabled.",
              }),
            );
            await dataProvider.updateBackupConfig(backup.id, {
              isActive: false,
            });
          } else if (error.name === "NotAllowedError") {
            showError(
              t("backup.run.permissionDenied", {
                id: backup.id,
                defaultValue:
                  "Permission denied for backup config {{id}}. Backup disabled.",
              }),
            );
            await dataProvider.updateBackupConfig(backup.id, {
              isActive: false,
            });
          }
        }

        // 4. Update Schedule (Always advance time to avoid stuck loop)
        const nextRun = new Date(now.getTime() + backup.frequency);
        const updatePayload: Partial<Omit<BackupConfig, "id">> = {
          nextBackup: nextRun.toISOString(),
        };

        if (isSuccess) {
          updatePayload.lastBackup = now.toISOString();
        }

        await dataProvider.updateBackupConfig(backup.id, updatePayload);
      }
    };

    const intervalId = setInterval(checkBackups, 60 * 1000); // Check every minute

    // Initial check on mount
    checkBackups();

    return () => clearInterval(intervalId);
  }, [dataProvider, t]);

  return null; // Headless component
};

export default BackupManager;
