import * as React from "react";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import PrivacyPolicyPage from "@/pages/PrivacyPolicyPage";
import TermsOfUsePage from "@/pages/TermsOfUsePage";
import { cn } from "@/lib/utils";

export type LegalDocument = "privacy" | "terms";

/**
 * Privacy policy or Terms of use as a window over the current screen, so
 * inside the app (and on phones) people keep their place and see the normal
 * app header, not the website's. Click outside or the X closes it. The public
 * pages at `/privacy` and `/terms` stay as they are for links and crawlers.
 */
export const LegalDialog = ({
  document,
  onClose,
}: {
  document: LegalDocument | null;
  onClose: () => void;
}) => {
  const { t } = useTranslation();
  const title =
    document === "terms"
      ? t("a11y.pageTitle.terms", { defaultValue: "Terms of use" })
      : t("a11y.pageTitle.privacy", { defaultValue: "Privacy policy" });
  return (
    <Dialog
      open={document !== null}
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent className="flex max-h-[85vh] w-[calc(100%-2rem)] max-w-3xl flex-col gap-0 overflow-hidden p-0">
        {/* A fixed title bar keeps the close button clear of the scrollbar. */}
        <div className="flex h-16 shrink-0 items-center border-b px-4 pr-16 sm:px-6 sm:pr-16">
          <DialogTitle className="text-base font-semibold">{title}</DialogTitle>
        </div>
        <DialogDescription className="sr-only">{title}</DialogDescription>
        <div className={cn("min-h-0 flex-1 overflow-y-auto")}>
          {document === "terms" ? (
            <TermsOfUsePage embedded />
          ) : document === "privacy" ? (
            <PrivacyPolicyPage embedded />
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
};

/** A link that opens the document in a dialog. Looks like the footer links. */
export const LegalLink = ({
  document,
  className,
  children,
}: {
  document: LegalDocument;
  className?: string;
  children: React.ReactNode;
}) => {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <button
        type="button"
        className={cn("touch-target", className)}
        onClick={() => setOpen(true)}
      >
        {children}
      </button>
      <LegalDialog
        document={open ? document : null}
        onClose={() => setOpen(false)}
      />
    </>
  );
};
