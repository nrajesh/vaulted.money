import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { BRAVE_FLAG_ADDRESS, detectBrave } from "@/utils/browserSupport";

/** Extra line for the "browser not supported" notices, shown in Brave only. */
export const BraveHint = ({ className }: { className?: string }) => {
  const { t } = useTranslation();
  const [isBrave, setIsBrave] = useState(false);
  useEffect(() => {
    let cancelled = false;
    void detectBrave().then((value) => {
      if (!cancelled) setIsBrave(value);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  if (!isBrave) return null;
  return (
    <p className={className}>
      {t("browserSupport.braveHint", {
        flag: BRAVE_FLAG_ADDRESS,
        defaultValue:
          "Brave has this switched off. Turn it on at {{flag}}, then relaunch Brave.",
      })}
    </p>
  );
};
