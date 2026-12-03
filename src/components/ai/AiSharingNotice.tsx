import { Check, ShieldAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAiConsentGranted } from "@/hooks/useAiConsentGranted";
import {
  consentDestination,
  requestAiConsent,
  revokeAiConsent,
  type ConsentProvider,
} from "@/utils/aiConsent";

/**
 * Says, next to a provider, what it may receive, who it is, and whether the
 * person has allowed it, with a button to allow or to take that back. It is
 * shown in the provider form (before anything is tested or saved) and on every
 * provider card, so the permission is easy to find and easy to withdraw.
 */
export const AiSharingNotice = ({
  provider,
  className,
}: {
  provider: ConsentProvider;
  className?: string;
}) => {
  const { t } = useTranslation();
  const allowed = useAiConsentGranted(provider);
  const destination = consentDestination(provider);
  const hasAddress = (() => {
    try {
      return !!new URL(provider.baseUrl).host;
    } catch {
      return false;
    }
  })();

  return (
    <div
      role="group"
      aria-label={t("aiPermission.noticeLabel", {
        defaultValue: "Data sharing",
      })}
      className={cn(
        "space-y-2 rounded-md border bg-muted/30 px-3 py-2 text-xs",
        className,
      )}
    >
      <p className="font-medium text-foreground">
        {t("aiPermission.noticeTitle", { defaultValue: "Data sharing" })}
      </p>
      <p className="text-muted-foreground">
        {t("aiPermission.noticeBody", {
          defaultValue:
            "If you allow it, this provider can receive payee names and the names of your categories and sub-categories, and your API key with a short test message. Amounts, dates, accounts and notes are never sent.",
        })}
      </p>
      <p
        className={cn(
          "flex items-start gap-2 font-medium",
          allowed
            ? "text-green-700 dark:text-green-400"
            : "text-amber-800 dark:text-amber-300",
        )}
        aria-live="polite"
      >
        {allowed ? (
          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
        ) : (
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
        )}
        <span className="min-w-0 break-words">
          {allowed
            ? t("aiPermission.statusAllowed", {
                destination,
                defaultValue: "Allowed: {{destination}} may receive this data.",
              })
            : t("aiPermission.statusNotAllowed", {
                destination,
                defaultValue:
                  "Not allowed yet. Nothing is sent to {{destination}} until you allow it.",
              })}
        </span>
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-auto min-h-9 whitespace-normal text-left"
        disabled={!allowed && !hasAddress}
        onClick={() =>
          allowed ? revokeAiConsent(provider) : void requestAiConsent(provider)
        }
      >
        {allowed
          ? t("aiPermission.withdraw", { defaultValue: "Withdraw permission" })
          : t("aiPermission.review", {
              defaultValue: "Review and allow sending",
            })}
      </Button>
    </div>
  );
};
