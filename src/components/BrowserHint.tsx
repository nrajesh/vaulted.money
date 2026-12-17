import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { BRAVE_FLAG_ADDRESS, detectBrave } from "@/utils/browserSupport";

type HintKind = "brave" | "firefox" | "safari" | null;

const kindFromUserAgent = (): HintKind => {
  const ua = navigator.userAgent;
  if (/firefox|fxios/i.test(ua)) return "firefox";
  if (/safari/i.test(ua) && !/chrome|chromium|crios|edg|opr/i.test(ua)) {
    return "safari";
  }
  return null;
};

/**
 * Extra line for the "browser not supported" notices. It names the way out for
 * the browser in use: a flag for Brave, a different browser for Firefox and
 * Safari. It shows nothing when the folder picker already works.
 */
export const BrowserHint = ({ className }: { className?: string }) => {
  const { t } = useTranslation();
  const [kind, setKind] = useState<HintKind>(null);
  useEffect(() => {
    if (typeof window === "undefined" || "showDirectoryPicker" in window) {
      return;
    }
    let cancelled = false;
    void detectBrave().then((isBrave) => {
      if (!cancelled) setKind(isBrave ? "brave" : kindFromUserAgent());
    });
    return () => {
      cancelled = true;
    };
  }, []);
  if (!kind) return null;
  return (
    <p className={className}>
      {kind === "brave"
        ? t("browserSupport.braveHint", {
            flag: BRAVE_FLAG_ADDRESS,
            defaultValue:
              "Brave has this switched off. Turn it on at {{flag}}, then relaunch Brave.",
          })
        : t("browserSupport.otherHint", {
            defaultValue:
              "This browser does not offer it at all. Use Chrome, Edge or the desktop app.",
          })}
    </p>
  );
};
