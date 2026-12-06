import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import logoSquareLight from "@/assets/logo-square-light.png";
import logoSquareDark from "@/assets/logo-square-dark.png";

/**
 * While a cover is up, everything else on the page is hidden and cannot be
 * reached by keyboard or screen reader. That includes dialogs, sheets and
 * toasts, which live outside the app's own wrapper. The cover itself is
 * rendered straight into `<body>` and stays clickable even when an open
 * dialog has switched pointer events off on the page.
 */
const useRestOfPageOut = () => {
  useEffect(() => {
    const changed: Element[] = [];
    Array.from(document.body.children).forEach((child) => {
      if (child.hasAttribute("data-lock-cover")) return;
      if (child.tagName === "SCRIPT" || child.tagName === "STYLE") return;
      if (!child.hasAttribute("inert")) {
        child.setAttribute("inert", "");
        changed.push(child);
      }
    });
    document.body.setAttribute("data-cover-shown", "");
    return () => {
      document.body.removeAttribute("data-cover-shown");
      changed.forEach((child) => child.removeAttribute("inert"));
    };
  }, []);
};

/**
 * The full-screen cover shared by the phone app lock and quick hide: the
 * logo, a title, one line of help and an Unlock button. `children` holds
 * anything extra (such as a way past an unlock method that stopped working).
 */
export const LockCover = ({
  title,
  body,
  unlockLabel,
  onUnlock,
  busy,
  children,
}: {
  title: string;
  body: string;
  unlockLabel: string;
  onUnlock: () => void;
  busy: boolean;
  children?: ReactNode;
}) => {
  useRestOfPageOut();
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-lock-title"
      data-lock-cover=""
      // Inline, so it holds even when a dialog has switched pointer events off
      // on the whole page.
      style={{ pointerEvents: "auto" }}
      className="fixed inset-0 z-[1000] flex flex-col items-center justify-center gap-6 bg-background px-6 pb-[var(--safe-area-bottom,0px)] text-center text-foreground"
    >
      <img
        src={logoSquareLight}
        alt=""
        className="h-20 w-20 rounded-2xl dark:hidden"
      />
      <img
        src={logoSquareDark}
        alt=""
        className="hidden h-20 w-20 rounded-2xl dark:block"
      />
      <div className="space-y-2">
        <h1 id="app-lock-title" className="text-xl font-semibold">
          {title}
        </h1>
        <p className="max-w-xs text-sm text-muted-foreground">{body}</p>
      </div>
      <Button onClick={onUnlock} disabled={busy} className="h-11 min-w-40">
        <Lock className="mr-2 h-4 w-4" aria-hidden="true" />
        {unlockLabel}
      </Button>
      {children}
    </div>,
    document.body,
  );
};
