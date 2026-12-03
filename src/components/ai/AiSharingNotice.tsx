import { Check, ShieldAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAiConsentGranted } from "@/hooks/useAiConsentGranted";
import {
  consentDestination,
  revokeAiConsent,
  type ConsentProvider,
} from "@/utils/aiConsent";

/**
 * One line next to a provider: is sending allowed or not, and to which
 * address. The only control is "Withdraw permission", shown once it has been
 * allowed. Allowing happens on the permission screen, which appears the first
 * time anything would be sent. Kept to one line on purpose: people skip blocks.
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

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-1 text-xs",
        allowed
          ? "text-green-700 dark:text-green-400"
          : "text-amber-800 dark:text-amber-300",
        className,
      )}
    >
      <p
        className="flex min-w-0 items-start gap-2 font-medium"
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
                defaultValue: "Allowed for {{destination}}.",
              })
            : t("aiPermission.statusNotAllowed", {
                destination,
                defaultValue:
                  "Not allowed. Nothing is sent to {{destination}}.",
              })}
        </span>
      </p>
      {allowed && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-auto min-h-9 whitespace-normal text-left"
          onClick={() => revokeAiConsent(provider)}
        >
          {t("aiPermission.withdraw", { defaultValue: "Withdraw permission" })}
        </Button>
      )}
    </div>
  );
};
