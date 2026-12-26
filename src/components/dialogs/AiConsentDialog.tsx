import { useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { Check, X } from "lucide-react";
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
        // Escape or clicking away counts as "Don’t allow".
        if (!open) pending?.answer(false);
      }}
    >
      <AlertDialogContent className="max-h-[90dvh] overflow-y-auto">
        <AlertDialogHeader className="text-left">
          <AlertDialogTitle>
            {t("aiPermission.title", {
              destination,
              defaultValue: "Send data to {{destination}}?",
            })}
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-2">
              <p>
                {pending?.custom
                  ? t("aiPermission.whoCustom", {
                      destination,
                      defaultValue:
                        "{{destination}} is an address you entered. Whoever runs it gets this data.",
                    })
                  : t("aiPermission.who", {
                      destination,
                      defaultValue:
                        "{{destination}} is a third party, not Vaulted Money. We never see this data.",
                    })}
              </p>
              {pending?.billCount ? (
                <p className="font-medium text-foreground">
                  {t("aiPermission.bills", {
                    count: pending.billCount,
                    defaultValue:
                      "This time: the text read from {{count}} bill, with everything on it: amounts, dates, names and any account numbers. The file itself is not sent.",
                  })}
                </p>
              ) : (
                <>
                  <div>
                    <p className="flex items-center gap-1.5 font-medium text-foreground">
                      <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {t("aiPermission.whatHeading", { defaultValue: "Sent:" })}
                    </p>
                    <ul className="list-disc space-y-1 pl-5">
                      <li>
                        {t("aiPermission.sendNames", {
                          defaultValue:
                            "Payee, category and sub-category names, for category suggestions.",
                        })}
                      </li>
                      <li>
                        {t("aiPermission.sendKey", {
                          defaultValue:
                            "Your API key and a test message, when you test or load models.",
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
                  <p className="flex items-start gap-1.5 font-medium text-foreground">
                    <X className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    {t("aiPermission.never", {
                      defaultValue:
                        "Never sent: amounts, dates, accounts, notes.",
                    })}
                  </p>
                </>
              )}
              <p>
                {t("aiPermission.policy", {
                  destination,
                  defaultValue:
                    "{{destination}} uses it under its own terms. We don’t control that. Withdraw any time in AI & agents.",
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
            {t("aiPermission.deny", { defaultValue: "Don’t allow" })}
          </AlertDialogCancel>
          <AlertDialogAction
            className="h-11"
            onClick={() => pending?.answer(true)}
          >
            {t("aiPermission.allow", { defaultValue: "Allow" })}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
