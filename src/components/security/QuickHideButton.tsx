import { useTranslation } from "react-i18next";
import { EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuickHide } from "@/lib/quickHide";

/** The top-bar button that covers the app at once (desktop and website). */
export const QuickHideButton = ({ className }: { className?: string }) => {
  const { t } = useTranslation();
  const { supported, controller } = useQuickHide();
  if (!supported || !controller) return null;
  const label = t("quickHide.header.hide", { defaultValue: "Hide the app" });
  return (
    <Button
      variant="ghost"
      size="icon"
      className={className}
      onClick={() => controller.hide()}
      aria-label={label}
    >
      <EyeOff
        className="h-5 w-5 text-slate-600 dark:text-gray-300"
        aria-hidden="true"
      />
      <span className="sr-only">{label}</span>
    </Button>
  );
};
