import type { LucideIcon } from "lucide-react";
import { ExternalLink, Globe } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { storeChannels, type StoreChannelKey } from "@/data/storeChannels";
import { cn } from "@/lib/utils";
import appleStoreIcon from "../../../documentation/store-icons/apple-app-store.svg";
import googlePlayIcon from "../../../documentation/store-icons/google-play.svg";
import microsoftStoreIcon from "../../../documentation/store-icons/microsoft-store.svg";
import polarIcon from "../../../documentation/store-icons/polar.svg";

/**
 * "Buy Vaulted Money" section for the website homepage: one card per place
 * the paid app is sold, then a row with the free web route. Every card links
 * to its current public route.
 *
 * Store marks identify each purchase option at a glance.
 */
const CHANNEL_DETAILS: Record<
  StoreChannelKey,
  { logo: string; descriptionKey: string; descriptionDefault: string }
> = {
  appStore: {
    logo: appleStoreIcon,
    descriptionKey: "supportPage.stores.appStore",
    descriptionDefault: "iPhone and iPad",
  },
  playStore: {
    logo: googlePlayIcon,
    descriptionKey: "supportPage.stores.playStore",
    descriptionDefault: "Android phones and tablets",
  },
  microsoftStore: {
    logo: microsoftStoreIcon,
    descriptionKey: "supportPage.stores.microsoftStore",
    descriptionDefault: "Windows devices",
  },
  polar: {
    logo: polarIcon,
    descriptionKey: "supportPage.stores.polar",
    descriptionDefault: "Mac, Windows and Linux",
  },
};

/** Free route for the web app. */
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
];

const freeCardClass =
  "flex h-full items-center gap-4 rounded-xl border border-slate-300 bg-white/60 px-5 py-4 text-slate-800 transition-colors hover:border-slate-500 hover:bg-white dark:border-slate-600 dark:bg-slate-900/40 dark:text-slate-100 dark:hover:border-slate-400 dark:hover:bg-slate-900";

/** Live store and Polar cards come first, followed by any pending channels. */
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
              "Pay once for the desktop app on Mac, Windows and Linux, with no subscription. The web edition is free; store apps and desktop installers are paid, with prices varying by country.",
          })}
        </p>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {orderedChannels.map((channel) => {
            const details = CHANNEL_DETAILS[channel.key];
            const isActive = Boolean(channel.active && channel.url);
            const body = (
              <>
                <img
                  src={details.logo}
                  alt=""
                  aria-hidden="true"
                  className="h-8 w-8 shrink-0 object-contain"
                />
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
                          defaultValue: "Paid · price varies by country",
                        })
                      : t("home.stores.comingSoon", {
                          defaultValue: "Coming soon",
                        })}
                  </span>
                  {isActive && channel.key === "polar" && (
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
