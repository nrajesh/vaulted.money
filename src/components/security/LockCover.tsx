import type { ReactNode } from "react";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import logoSquareLight from "@/assets/logo-square-light.png";
import logoSquareDark from "@/assets/logo-square-dark.png";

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
}) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-labelledby="app-lock-title"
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
    <Button onClick={onUnlock} disabled={busy} className="min-w-40">
      <Lock className="mr-2 h-4 w-4" aria-hidden="true" />
      {unlockLabel}
    </Button>
    {children}
  </div>
);
