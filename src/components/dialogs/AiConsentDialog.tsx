import { useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { getPendingAiConsent, subscribeAiConsent } from "@/utils/aiConsent";

/**
 * The permission question. It appears before anything is sent to an AI
 * provider: when the person tests a connection, loads a model list or asks
 * for category suggestions, and from the "Allow" button beside each provider.
 * It says what would be sent, who receives it and how to take permission back.
 * Mounted at the app root; opened by `requestAiConsent` in
 * `src/utils/aiConsent.ts`.
 */
export const AiConsentDialog = () => {
  const { t } = useTranslation();
  const pending = useSyncExternalStore(
    subscribeAiConsent,
    getPendingAiConsent,
    () => null,
  );
  const destination = pending?.providerName ?? "";

  return (
    <AlertDialog
      open={pending !== null}
      onOpenChange={(open) => {
        // Escape or clicking away counts as "Don't allow".
        if (!open) pending?.answer(false);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t("aiPermission.title", {
              destination,
              defaultValue:
                "Allow Vaulted Money to send data to {{destination}}?",
            })}
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-3">
              <p>
                {pending?.custom
                  ? t("aiPermission.whoCustom", {
                      destination,
                      defaultValue:
                        "{{destination}} is an address you entered. Whoever runs it receives this data. That may be another computer or a company.",
                    })
                  : t("aiPermission.who", {
                      destination,
                      defaultValue:
                        "{{destination}} is an outside AI service, not part of Vaulted Money. Vaulted Money has no server and never sees this data.",
                    })}
              </p>
              <div>
                <p className="font-medium text-foreground">
                  {t("aiPermission.whatHeading", {
                    defaultValue: "What would be sent:",
                  })}
                </p>
                <ul className="mt-1 list-disc space-y-1 pl-5">
                  <li>
                    {t("aiPermission.sendNames", {
                      defaultValue:
                        'Payee names, such as "Starbucks", and the names of your categories and sub-categories, when you ask for category suggestions.',
                    })}
                  </li>
                  <li>
                    {t("aiPermission.sendKey", {
                      defaultValue:
                        "Your API key and a short test message, when you test the connection or load the list of models.",
                    })}
                  </li>
                </ul>
              </div>
              {pending?.payeeCount ? (
                <p className="font-medium text-foreground">
                  {t("aiConsent.thisTime", {
                    count: pending.payeeCount,
                    defaultValue: "This time: {{count}} payee names.",
                  })}
                </p>
              ) : null}
              <p>
                {t("aiPermission.never", {
                  defaultValue:
                    "Never sent: amounts, dates, accounts, notes or any other part of your ledger.",
                })}
              </p>
              <p>
                {t("aiPermission.policy", {
                  destination,
                  defaultValue:
                    "{{destination}} handles this data under its own privacy policy. Nothing is sent unless you allow it, and you can take your permission back any time under AI & agents.",
                })}
              </p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            className="h-11"
            onClick={() => pending?.answer(false)}
          >
            {t("aiPermission.deny", { defaultValue: "Don't allow" })}
          </AlertDialogCancel>
          <AlertDialogAction
            className="h-11"
            onClick={() => pending?.answer(true)}
          >
            {t("aiPermission.allow", { defaultValue: "Allow sending" })}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
