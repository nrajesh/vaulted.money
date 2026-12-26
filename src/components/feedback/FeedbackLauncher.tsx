import * as React from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import { AlertTriangle, Bug, Lightbulb, MessageSquarePlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  FEEDBACK_KIND,
  type FeedbackKind,
  buildFeedbackDiagnostics,
  buildFeedbackEmail,
  buildGitHubFeedbackUrl,
} from "@/utils/feedbackLinks";
import {
  type EnvironmentInfo,
  getBuildNumber,
  getDetailedEnvironmentInfo,
  getEnvironmentInfo,
} from "@/utils/environmentInfo";
import { showError, showSuccess } from "@/utils/toast";

const OPTIONS: Array<{
  kind: FeedbackKind;
  /** Translation key prefix, e.g. "bug" -> feedback.bug.title */
  id: "bug" | "idea" | "security";
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    kind: FEEDBACK_KIND.BUG,
    id: "bug",
    title: "Report an issue",
    description: "Something is not working as it should.",
    icon: Bug,
  },
  {
    kind: FEEDBACK_KIND.FEEDBACK,
    id: "idea",
    title: "Share feedback",
    description: "Suggest an improvement or feature request.",
    icon: Lightbulb,
  },
  {
    kind: FEEDBACK_KIND.VULNERABILITY,
    id: "security",
    title: "Security vulnerability",
    description: "Use responsible disclosure from the security policy page.",
    icon: AlertTriangle,
  },
];

interface FeedbackLauncherProps {
  triggerClassName?: string;
  /** Show "Give feedback" as visible text (help drawer) instead of an icon. */
  showLabel?: boolean;
  /**
   * For a menu item that opens the dialog: the caller owns the open state and
   * no button is drawn.
   */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export const FeedbackLauncher = ({
  triggerClassName,
  showLabel = false,
  open: openProp,
  onOpenChange,
}: FeedbackLauncherProps) => {
  const { t } = useTranslation();
  const location = useLocation();
  const [ownOpen, setOwnOpen] = React.useState(false);
  const isControlled = openProp !== undefined;
  const open = isControlled ? openProp : ownOpen;
  const setOpen = React.useCallback(
    (next: boolean) => {
      setOwnOpen(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );
  const [selectedKind, setSelectedKind] = React.useState<FeedbackKind>(
    FEEDBACK_KIND.BUG,
  );
  // Read ahead, while the dialog is open, so "Open GitHub issue" can stay a
  // plain click (a browser blocks a new tab opened after waiting).
  const [build, setBuild] = React.useState("");
  const [environment, setEnvironment] = React.useState<EnvironmentInfo | null>(
    null,
  );
  React.useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void getBuildNumber().then((value) => {
      if (!cancelled) setBuild(value);
    });
    void getDetailedEnvironmentInfo().then((value) => {
      if (!cancelled) setEnvironment(value);
    });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const copyDiagnostics = React.useCallback(async () => {
    const diagnosticsText = buildFeedbackDiagnostics({
      pathname: location.pathname,
      environment: await getDetailedEnvironmentInfo(),
      build: await getBuildNumber(),
      language: navigator.language,
      screen: `${window.screen.width}x${window.screen.height} @${window.devicePixelRatio}x`,
      feedbackKind: selectedKind,
    });

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(diagnosticsText);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = diagnosticsText;
        textArea.setAttribute("readonly", "");
        textArea.style.position = "fixed";
        textArea.style.opacity = "0";
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }
      showSuccess(t("feedback.copied", { defaultValue: "Diagnostics copied" }));
    } catch {
      showError(
        t("feedback.copyFailed", {
          defaultValue: "Unable to copy diagnostics",
        }),
      );
    }
  }, [location.pathname, selectedKind, t]);

  const context = React.useCallback(
    () => ({
      pathname: location.pathname,
      environment: environment ?? getEnvironmentInfo(),
      build,
    }),
    [build, environment, location.pathname],
  );
  const openGitHub = React.useCallback(() => {
    window.open(
      buildGitHubFeedbackUrl(selectedKind, context()),
      "_blank",
      "noopener,noreferrer",
    );
    setOpen(false);
  }, [context, selectedKind, setOpen]);
  // Security reports keep their own route; everything else is an email.
  const handleContinue = React.useCallback(() => {
    if (selectedKind === FEEDBACK_KIND.VULNERABILITY) return openGitHub();
    window.location.href = buildFeedbackEmail(selectedKind, context());
    setOpen(false);
  }, [context, openGitHub, selectedKind, setOpen]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!isControlled && (
        <DialogTrigger asChild>
          <Button
            variant={showLabel ? "outline" : "ghost"}
            size={showLabel ? "default" : "icon"}
            aria-label={
              showLabel
                ? undefined
                : t("feedback.give", { defaultValue: "Give feedback" })
            }
            title={t("feedback.tooltip", { defaultValue: "Feedback" })}
            className={triggerClassName}
          >
            <MessageSquarePlus
              className={showLabel ? "mr-2 size-4" : "size-5"}
              aria-hidden="true"
            />
            <span className={showLabel ? undefined : "sr-only"}>
              {t("feedback.give", { defaultValue: "Give feedback" })}
            </span>
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>
            {t("feedback.dialogTitle", { defaultValue: "Share feedback" })}
          </DialogTitle>
          <DialogDescription>
            {t("feedbackEmail.about", {
              defaultValue:
                "Opens an email in your mail app. Nothing is sent until you press Send.",
            })}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 py-2">
          {OPTIONS.map((option) => {
            const Icon = option.icon;
            const isSelected = option.kind === selectedKind;
            return (
              <button
                key={option.kind}
                type="button"
                onClick={() => setSelectedKind(option.kind)}
                className={cn(
                  "w-full rounded-lg border p-4 text-left transition-colors",
                  "hover:border-primary/50 hover:bg-muted/30",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  isSelected && "border-primary bg-primary/5",
                )}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 rounded-md bg-muted p-2">
                    <Icon className="size-4" />
                  </div>
                  <div>
                    <p className="font-medium">
                      {t(`feedback.${option.id}.title`, {
                        defaultValue: option.title,
                      })}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {t(`feedback.${option.id}.description`, {
                        defaultValue: option.description,
                      })}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {selectedKind !== FEEDBACK_KIND.VULNERABILITY && (
          <Button
            variant="link"
            className="h-auto justify-start whitespace-normal p-0 text-left text-xs"
            onClick={openGitHub}
          >
            {t("feedbackEmail.github", {
              defaultValue: "Or report it on GitHub",
            })}
          </Button>
        )}

        <DialogFooter className="gap-2">
          <Button variant="secondary" onClick={copyDiagnostics}>
            {t("feedback.copy", { defaultValue: "Copy diagnostics" })}
          </Button>
          <Button variant="outline" onClick={() => setOpen(false)}>
            {t("dialogs.common.cancel", { defaultValue: "Cancel" })}
          </Button>
          <Button onClick={handleContinue}>
            {selectedKind === FEEDBACK_KIND.VULNERABILITY
              ? t("feedback.openSecurity", {
                  defaultValue: "Open security policy",
                })
              : t("feedbackEmail.send", { defaultValue: "Write an email" })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
