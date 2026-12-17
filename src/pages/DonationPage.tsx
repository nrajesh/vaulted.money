import appleStoreIcon from "../../documentation/store-icons/apple-app-store.svg";
import googlePlayIcon from "../../documentation/store-icons/google-play.svg";
import microsoftStoreIcon from "../../documentation/store-icons/microsoft-store.svg";
import polarIcon from "../../documentation/store-icons/polar.svg";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  BookOpen,
  Check,
  Code2,
  Heart,
  ShieldCheck,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ThemedCard,
  ThemedCardContent,
  ThemedCardHeader,
  ThemedCardTitle,
} from "@/components/ThemedCard";
import { storeChannels, type StoreChannelKey } from "@/data/storeChannels";
import { DOCS_SITE_URL } from "@/utils/feedbackLinks";

const REPO_URL = "https://github.com/nrajesh/vaulted.money";
const SPONSORS_URL = "https://github.com/sponsors/nrajesh";

/**
 * Store cards use generic device icons, not the stores' logos: Apple's and
 * Google's badges may only be shown once a listing is live (and link to it).
 */
const STORE_DETAILS: Record<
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
    descriptionDefault: "Mac and Linux",
  },
};

const BulletList = ({ items }: { items: string[] }) => (
  <ul className="space-y-3">
    {items.map((item) => (
      <li key={item} className="flex gap-3 text-sm leading-relaxed">
        <Check
          className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400"
          aria-hidden="true"
        />
        <span>{item}</span>
      </li>
    ))}
  </ul>
);

/**
 * "Support the project": why Vaulted Money exists, and the optional ways to
 * support it (pay once in a store when live, GitHub Sponsors, or free help).
 * Hidden on iOS and Android, where store rules limit links to outside
 * payments.
 */
export default function DonationPage() {
  const { t } = useTranslation();

  const whyPoints = [
    t("supportPage.why.affordable", {
      defaultValue:
        "Knowing what you earn, spend and have left shouldn't need a subscription. It's addition, subtraction and honest record-keeping.",
    }),
    t("supportPage.why.onDevice", {
      defaultValue:
        "Your money stays on your device. There's no Vaulted Money account and no server to send it to.",
    }),
    t("supportPage.why.noTracking", {
      defaultValue: "No ads, no tracking and no selling your data.",
    }),
    t("supportPage.why.offline", {
      defaultValue:
        "Works fully offline. AI is optional, off by default, and uses your own key.",
    }),
    t("supportPage.why.openSource", {
      defaultValue:
        "Open source under the MIT licence: anyone can read the code, adapt it or translate it.",
    }),
  ];

  const helpPoints = [
    t("supportPage.help.allFree", {
      defaultValue:
        "Every feature stays free. Paying unlocks nothing extra, and nothing is held back.",
    }),
    t("supportPage.help.payOnce", {
      defaultValue:
        "You can pay once for the desktop app now, and for the phone apps when they reach the stores, to support solo development. Same app, no subscription.",
    }),
    t("supportPage.help.private", {
      defaultValue:
        "Paying never links to your money data. There's no account to link it to.",
    }),
    t("supportPage.help.sponsors", {
      defaultValue:
        "Want to help now? GitHub Sponsors takes one-time or monthly support.",
    }),
    t("supportPage.help.freeWays", {
      defaultValue:
        "Can't pay? A GitHub star, a bug report or telling a friend helps too.",
    }),
  ];

  return (
    <div className="page-container">
      <div className="app-page-header">
        <h1 className="app-gradient-title app-page-title">
          {t("supportPage.title", { defaultValue: "Support the project" })}
        </h1>
        <p className="app-page-subtitle">
          {t("supportPage.subtitle", {
            defaultValue:
              "Vaulted Money is free, open source and private. Supporting it is optional.",
          })}
        </p>
      </div>

      <div className="grid items-start gap-6 md:grid-cols-2">
        <ThemedCard>
          <ThemedCardHeader>
            <ThemedCardTitle
              as="h2"
              className="flex items-center gap-2 text-xl"
            >
              <ShieldCheck
                className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400"
                aria-hidden="true"
              />
              {t("supportPage.why.title", {
                defaultValue: "Why Vaulted Money exists",
              })}
            </ThemedCardTitle>
          </ThemedCardHeader>
          <ThemedCardContent className="space-y-6 pt-5">
            <BulletList items={whyPoints} />
            {/* Where to read more: the docs site and the code itself. */}
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Button
                asChild
                variant="outline"
                className="h-auto min-h-11 gap-2 whitespace-normal"
              >
                <a
                  href={DOCS_SITE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {t("supportPage.why.docsButton", {
                    defaultValue: "Read the docs",
                  })}
                </a>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-auto min-h-11 gap-2 whitespace-normal"
              >
                <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
                  <Code2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {t("supportPage.why.sourceButton", {
                    defaultValue: "View the source",
                  })}
                </a>
              </Button>
            </div>
          </ThemedCardContent>
        </ThemedCard>

        <ThemedCard>
          <ThemedCardHeader>
            <ThemedCardTitle
              as="h2"
              className="flex items-center gap-2 text-xl"
            >
              <Heart
                className="h-5 w-5 shrink-0 text-pink-600 dark:text-pink-400"
                aria-hidden="true"
              />
              {t("supportPage.help.title", {
                defaultValue: "Supporting it is optional",
              })}
            </ThemedCardTitle>
          </ThemedCardHeader>
          <ThemedCardContent className="space-y-6 pt-5">
            <BulletList items={helpPoints} />
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Button
                asChild
                className="h-auto min-h-11 gap-2 whitespace-normal bg-pink-700 text-white hover:bg-pink-800 dark:bg-pink-600 dark:hover:bg-pink-700"
              >
                <a
                  href={SPONSORS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Heart className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {t("supportPage.help.sponsorButton", {
                    defaultValue: "Sponsor on GitHub",
                  })}
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-auto min-h-11 gap-2 whitespace-normal"
              >
                <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
                  <Star className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {t("supportPage.help.starButton", {
                    defaultValue: "Star on GitHub",
                  })}
                </a>
              </Button>
            </div>
          </ThemedCardContent>
        </ThemedCard>
      </div>

      <section className="space-y-4" aria-labelledby="support-stores-title">
        <div>
          <h2
            id="support-stores-title"
            className="text-lg font-semibold text-foreground"
          >
            {t("supportPage.stores.title", {
              defaultValue: "Pay once in a store",
            })}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t("supportPage.stores.note", {
              defaultValue: "Links appear here once each listing is live.",
            })}
          </p>
        </div>
        {/* One short list: a "coming soon" store needs a line, not a card. */}
        <ThemedCard>
          <ul className="divide-y">
            {storeChannels.map((channel) => {
              const details = STORE_DETAILS[channel.key];
              const isLive = channel.active && channel.url;
              return (
                <li
                  key={channel.key}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6"
                >
                  <img
                    src={details.logo}
                    alt=""
                    aria-hidden="true"
                    className="h-8 w-8 shrink-0 object-contain"
                  />
                  <div className="min-w-[10rem] flex-1">
                    <p className="font-semibold text-foreground">
                      {/* Named for what it is, not for the payment firm. */}
                      {channel.key === "polar"
                        ? t("home.stores.desktopTitle", {
                            defaultValue: "Desktop app",
                          })
                        : channel.label}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {t(details.descriptionKey, {
                        defaultValue: details.descriptionDefault,
                      })}
                    </p>
                  </div>
                  {isLive ? (
                    <Button
                      asChild
                      className="h-auto min-h-11 w-full whitespace-normal sm:w-64"
                    >
                      <a
                        href={channel.url!}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {t("supportPage.stores.getIt", {
                          store: channel.label,
                          defaultValue: "Get it on {{store}}",
                        })}
                      </a>
                    </Button>
                  ) : (
                    <Badge variant="secondary">
                      {t("supportPage.stores.comingSoon", {
                        defaultValue: "Coming soon",
                      })}
                    </Badge>
                  )}
                </li>
              );
            })}
          </ul>
        </ThemedCard>
      </section>
    </div>
  );
}
