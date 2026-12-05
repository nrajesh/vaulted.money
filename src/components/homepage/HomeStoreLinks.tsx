import type { LucideIcon } from "lucide-react";
import { ExternalLink, Globe, Monitor, Smartphone, Tablet } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { storeChannels, type StoreChannelKey } from "@/data/storeChannels";
import {
  GITHUB_LATEST_RELEASE_URL,
  TESTFLIGHT_BETA_URL,
} from "@/utils/feedbackLinks";
import { cn } from "@/lib/utils";

/**
 * "Buy Vaulted Money" section for the website homepage: one card per place
 * the paid app is sold, then a row with the free route for every platform
 * (web app, desktop and Android downloads on GitHub, building the iPhone app)
 * so it is clear that each platform also has a free option. A card is a link only once its listing is live
 * (`active` and `url` in `storeChannels`); until then it is a dashed,
 * non-clickable "Coming soon" card.
 *
 * Generic device icons, not the stores' logos: Apple's and Google's badges
 * may only be shown once a listing is live (and link to it). When a phone
 * listing goes live, replace its icon with the store's official badge.
 */
const CHANNEL_DETAILS: Record<
  StoreChannelKey,
  { icon: LucideIcon; descriptionKey: string; descriptionDefault: string }
> = {
  appStore: {
    icon: Smartphone,
    descriptionKey: "supportPage.stores.appStore",
    descriptionDefault: "iPhone and iPad",
  },
  playStore: {
    icon: Smartphone,
    descriptionKey: "supportPage.stores.playStore",
    descriptionDefault: "Android phones and tablets",
  },
  polar: {
    icon: Monitor,
    descriptionKey: "supportPage.stores.polar",
    descriptionDefault: "Mac, Windows and Linux",
  },
};

/** The free route for every platform. Desktop and Android files come from
 *  the latest GitHub release; the iPhone app can only be built from source. */
const FREE_ROUTES: {
  key: string;
  icon: LucideIcon;
  titleKey: string;
  titleDefault: string;
  actionKey: string;
  actionDefault: string;
  href: string;
  kind: "route" | "anchor" | "external";
}[] = [
  {
    key: "web",
    icon: Globe,
    titleKey: "home.stores.freeWebTitle",
    titleDefault: "Web app",
    actionKey: "home.stores.freeWebAction",
    actionDefault: "Open in your browser",
    href: "/ledgers",
    kind: "route",
  },
  {
    key: "desktop",
    icon: Monitor,
    titleKey: "home.stores.freeDesktopTitle",
    titleDefault: "Desktop devices",
    actionKey: "home.stores.freeDesktopAction",
    actionDefault: "Download from GitHub",
    href: GITHUB_LATEST_RELEASE_URL,
    kind: "external",
  },
  {
    key: "android",
    icon: Smartphone,
    titleKey: "home.stores.freeAndroidTitle",
    titleDefault: "Android devices",
    actionKey: "home.stores.freeAndroidAction",
    actionDefault: "Download the APK from GitHub",
    href: GITHUB_LATEST_RELEASE_URL,
    kind: "external",
  },
  {
    key: "ios",
    icon: Tablet,
    titleKey: "supportPage.stores.appStore",
    titleDefault: "iPhone and iPad",
    actionKey: "home.stores.freeIosAction",
    actionDefault: "Join the beta on TestFlight",
    href: TESTFLIGHT_BETA_URL,
    kind: "external",
  },
];

const freeCardClass =
  "flex h-full items-center gap-4 rounded-xl border border-slate-300 bg-white/60 px-5 py-4 text-slate-800 transition-colors hover:border-slate-500 hover:bg-white dark:border-slate-600 dark:bg-slate-900/40 dark:text-slate-100 dark:hover:border-slate-400 dark:hover:bg-slate-900";

/** The one you can buy now comes first; the "Coming soon" cards follow. */
const orderedChannels = [...storeChannels].sort(
  (a, b) =>
    Number(Boolean(b.active && b.url)) - Number(Boolean(a.active && a.url)),
);

export default function HomeStoreLinks() {
  const { t } = useTranslation();
  return (
    <section
      id="buy"
      className="scroll-mt-24 border-b border-slate-200 px-4 py-10 dark:border-border sm:scroll-mt-28 sm:py-12"
    >
      <div className="mx-auto max-w-7xl">
        <h2 className="mb-2 text-2xl font-bold tracking-normal text-[hsl(var(--brand-accent-text))] sm:text-3xl dark:text-[hsl(var(--brand-accent-soft))]">
          {t("home.stores.heading", { defaultValue: "Buy Vaulted Money" })}
        </h2>
        <p className="mb-6 max-w-4xl text-pretty text-slate-600 dark:text-slate-300">
          {t("home.stores.lead", {
            defaultValue:
              "Pay once and the desktop app is yours: one purchase covers Mac, Windows and Linux, with no subscription and no account. It is the same app as the free versions, so buying pays one developer to keep improving it. The phone apps are coming soon.",
          })}
        </p>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {orderedChannels.map((channel) => {
            const details = CHANNEL_DETAILS[channel.key];
            const Icon = details.icon;
            const isActive = Boolean(channel.active && channel.url);
            const body = (
              <>
                <Icon className="h-7 w-7 shrink-0" aria-hidden="true" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="break-words text-base font-semibold">
                    {/* The desktop card is named for what it is, not for the
                        payment firm that handles checkout. */}
                    {channel.key === "polar"
                      ? t("home.stores.desktopTitle", {
                          defaultValue: "Desktop app",
                        })
                      : channel.label}
                  </span>
                  <span className="break-words text-sm">
                    {t(details.descriptionKey, {
                      defaultValue: details.descriptionDefault,
                    })}
                  </span>
                  <span className="mt-1 text-sm font-semibold">
                    {isActive
                      ? t("home.stores.desktopPrice", {
                          defaultValue: "€9.99 one-time",
                        })
                      : t("home.stores.comingSoon", {
                          defaultValue: "Coming soon",
                        })}
                  </span>
                  {isActive && (
                    <span className="text-xs">
                      {t("home.stores.checkoutBy", {
                        defaultValue: "Checkout by Polar",
                      })}
                    </span>
                  )}
                </span>
                {isActive && (
                  <ExternalLink
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                )}
              </>
            );
            const cardClass =
              "flex h-full items-center gap-4 rounded-xl border px-5 py-4";
            return (
              <li key={channel.key}>
                {isActive ? (
                  <a
                    href={channel.url!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      cardClass,
                      "border-slate-900 bg-slate-900 text-white transition-colors hover:bg-slate-700 dark:border-white dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200",
                    )}
                  >
                    {body}
                  </a>
                ) : (
                  <div
                    aria-disabled="true"
                    className={cn(
                      cardClass,
                      "border-dashed border-slate-500 text-slate-600 dark:text-slate-300",
                    )}
                  >
                    {body}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <h3 className="mt-8 mb-3 text-lg font-semibold">
          {t("home.stores.freeHeading", { defaultValue: "Or get it free" })}
        </h3>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FREE_ROUTES.map((route) => {
            const Icon = route.icon;
            const body = (
              <>
                <Icon className="h-6 w-6 shrink-0" aria-hidden="true" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="break-words font-semibold">
                    {t(route.titleKey, { defaultValue: route.titleDefault })}
                  </span>
                  <span className="break-words text-sm underline underline-offset-4">
                    {t(route.actionKey, { defaultValue: route.actionDefault })}
                  </span>
                </span>
              </>
            );
            return (
              <li key={route.key} className="min-w-0">
                {route.kind === "route" ? (
                  <Link to={route.href} className={freeCardClass}>
                    {body}
                  </Link>
                ) : route.kind === "anchor" ? (
                  <a href={route.href} className={freeCardClass}>
                    {body}
                  </a>
                ) : (
                  <a
                    href={route.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={freeCardClass}
                  >
                    {body}
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
