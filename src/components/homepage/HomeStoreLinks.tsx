import type { LucideIcon } from "lucide-react";
import { ExternalLink, Monitor, Smartphone } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { storeChannels, type StoreChannelKey } from "@/data/storeChannels";
import { GITHUB_LATEST_RELEASE_URL } from "@/utils/feedbackLinks";
import { cn } from "@/lib/utils";

/**
 * "Buy Vaulted Money" section for the website homepage: one card per place
 * the paid app is sold, then one short line with the free routes (web app,
 * desktop downloads on GitHub, building the phone apps) so it is clear every
 * platform also has a free option. A card is a link only once its listing is live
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

const freeLinkClass =
  "font-medium text-slate-800 underline underline-offset-4 hover:text-slate-950 dark:text-slate-100 dark:hover:text-white";

export default function HomeStoreLinks() {
  const { t } = useTranslation();
  return (
    <section
      id="buy"
      className="scroll-mt-24 border-b border-slate-200 px-4 py-10 dark:border-border sm:scroll-mt-28 sm:py-12"
    >
      <div className="mx-auto max-w-7xl">
        <h2 className="app-gradient-title text-2xl font-semibold mb-2">
          {t("home.stores.heading", { defaultValue: "Buy Vaulted Money" })}
        </h2>
        <p className="mb-6 max-w-3xl text-slate-600 dark:text-slate-300">
          {t("home.stores.lead", {
            defaultValue:
              "The desktop app is on sale now; the phone apps are coming soon. Buying supports continued development.",
          })}
        </p>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {storeChannels.map((channel) => {
            const details = CHANNEL_DETAILS[channel.key];
            const Icon = details.icon;
            const isActive = Boolean(channel.active && channel.url);
            const body = (
              <>
                <Icon className="h-7 w-7 shrink-0" aria-hidden="true" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="break-words text-base font-semibold">
                    {channel.label}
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
                          defaultValue: "Coming Soon",
                        })}
                  </span>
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
        <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
          <span className="font-semibold text-slate-800 dark:text-slate-100">
            {t("home.stores.freeLabel", { defaultValue: "Or use it free:" })}
          </span>
          <Link to="/ledgers" className={freeLinkClass}>
            {t("home.stores.freeWeb", { defaultValue: "In your browser" })}
          </Link>
          <span aria-hidden="true">·</span>
          <a
            href={GITHUB_LATEST_RELEASE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={freeLinkClass}
          >
            {t("home.stores.freeDesktop", {
              defaultValue: "Desktop download on GitHub",
            })}
          </a>
          <span aria-hidden="true">·</span>
          <a href="#install" className={freeLinkClass}>
            {t("home.stores.freePhones", {
              defaultValue: "Build the phone apps yourself",
            })}
          </a>
        </p>
      </div>
    </section>
  );
}
