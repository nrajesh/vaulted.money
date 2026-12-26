import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { setPdfPasswordAsker } from "@/utils/attachments/pdfPassword";

interface Question {
  fileName: string;
  wrong: boolean;
  answer: (password: string | null) => void;
}

/** The one window that asks for a locked PDF's password, mounted once. */
export const PdfPasswordHost = () => {
  const { t } = useTranslation();
  const [question, setQuestion] = useState<Question | null>(null);
  const [password, setPassword] = useState("");
  const pending = useRef<Question["answer"]>(undefined);

  useEffect(() => {
    setPdfPasswordAsker(
      (asked) =>
        new Promise((resolve) => {
          pending.current = resolve;
          setPassword("");
          setQuestion({ ...asked, answer: resolve });
        }),
    );
    return () => {
      setPdfPasswordAsker(undefined);
      pending.current?.(null);
    };
  }, []);

  const answer = (value: string | null) => {
    question?.answer(value);
    setQuestion(null);
  };

  return (
    <Dialog open={!!question} onOpenChange={(open) => !open && answer(null)}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>
            {t("pdfPassword.title", { defaultValue: "Locked PDF" })}
          </DialogTitle>
          <DialogDescription className="break-words">
            {t("pdfPassword.about", {
              fileName: question?.fileName,
              defaultValue:
                "Enter the password for {{fileName}}. It is only used to open the file and is not saved.",
            })}
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            if (password) answer(password);
          }}
          className="flex flex-col gap-3"
        >
          <Input
            type="password"
            autoComplete="off"
            autoFocus
            aria-label={t("pdfPassword.label", { defaultValue: "Password" })}
            aria-invalid={question?.wrong}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {question?.wrong && (
            <p role="alert" className="text-sm text-red-700 dark:text-red-400">
              {t("pdfPassword.wrong", {
                defaultValue: "That password did not open the file.",
              })}
            </p>
          )}
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => answer(null)}
            >
              {t("common.cancel", { defaultValue: "Cancel" })}
            </Button>
            <Button type="submit" disabled={!password}>
              {t("pdfPassword.open", { defaultValue: "Open" })}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
