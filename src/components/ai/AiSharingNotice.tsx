import { Check, Info } from "lucide-react";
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
 * One line next to a provider. Until it is allowed, the line says what using
 * the provider sends and to which address, and that the person is asked
 * first. It is neutral on purpose: setting up a provider is how someone
 * chooses to send data, so a warning saying "nothing is sent" read as
 * contradicting the feature. Once allowed it says so and offers "Withdraw
 * permission". Allowing happens on the permission screen, which appears the
 * first time anything would be sent. Kept to one line on purpose: people
 * skip blocks.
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
          : "text-muted-foreground",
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
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
        )}
        <span className="min-w-0 break-words">
          {allowed
            ? t("aiPermission.statusAllowed", {
                destination,
                defaultValue: "Allowed for {{destination}}.",
              })
            : t("aiPermission.statusAsk", {
                destination,
                defaultValue:
                  "Using this provider sends payee, category and sub-category names to {{destination}}. You’ll be asked to allow it first.",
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
