import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  NAV_GROUPS,
  isNavItemActive,
  type NavItem,
} from "@/components/navigation/navConfig";

const APP_NAME = "Vaulted Money";

/** Pages that are not menu items, with the text key that names them. */
const EXTRA_TITLES: Record<string, { key: string; defaultValue: string }> = {
  "/ledgers": { key: "a11y.pageTitle.ledgers", defaultValue: "Ledgers" },
  "/privacy": { key: "a11y.pageTitle.privacy", defaultValue: "Privacy policy" },
  "/terms": { key: "a11y.pageTitle.terms", defaultValue: "Terms of use" },
  "/acknowledgments": {
    key: "a11y.pageTitle.acknowledgments",
    defaultValue: "Acknowledgments",
  },
};

/**
 * The menu entry for a path, with its parent when it has one (the two Reports
 * pages), read from the same list the menus use so titles match the menu.
 */
const findNavTrail = (pathname: string): NavItem[] | undefined => {
  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      if (!isNavItemActive(item, pathname)) continue;
      const child = item.children?.find((c) => isNavItemActive(c, pathname));
      return child ? [item, child] : [item];
    }
  }
  return undefined;
};

/**
 * Sets the browser tab title for the current page, so tabs, history and screen
 * readers say where you are instead of every page being titled alike. The
 * homepage keeps the title from index.html.
 */
export function DocumentTitle() {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const defaultTitle = useRef(document.title);

  useEffect(() => {
    let page: string | undefined;
    if (pathname === "/") {
      document.title = defaultTitle.current;
      return;
    }
    const trail = findNavTrail(pathname);
    if (trail) {
      const labels = trail.map((item) =>
        t(item.labelKey, { defaultValue: item.defaultLabel }),
      );
      page =
        labels.length === 2
          ? t("a11y.pageTitle.sectionPage", {
              section: labels[0],
              page: labels[1],
              defaultValue: "{{section}}: {{page}}",
            })
          : labels[0];
    } else if (EXTRA_TITLES[pathname]) {
      const extra = EXTRA_TITLES[pathname];
      page = t(extra.key, { defaultValue: extra.defaultValue });
    } else {
      page = t("a11y.pageTitle.notFound", { defaultValue: "Page not found" });
    }
    document.title = `${page} · ${APP_NAME}`;
  }, [pathname, t]);

  return null;
}
