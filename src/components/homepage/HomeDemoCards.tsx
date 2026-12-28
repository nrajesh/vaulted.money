import { useRef, useState } from "react";
import { ArrowRight, Clock, ExternalLink, Play } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import noteDemoVideo from "../../../marketing/search-demo/final/vaulted-money-note.mp4";
import noteDemoPoster from "@/assets/note-demo-poster.webp";
import siriDemoVideo from "../../../marketing/search-demo/final/vaulted-money-siri.mp4";
import siriDemoPoster from "@/assets/siri-demo-poster.webp";
import terminalDemoVideo from "../../../marketing/search-demo/final/vaulted-money-terminal.mp4";
import terminalDemoPoster from "@/assets/terminal-demo-poster.webp";
import aheadDemoVideo from "../../../marketing/search-demo/final/vaulted-money-ahead.mp4";
import aheadDemoPoster from "@/assets/ahead-demo-poster.webp";
import searchDemoVideo from "../../../marketing/search-demo/final/vaulted-money-search.mp4";
import searchDemoPoster from "@/assets/search-demo-poster.svg";
import aiDemoVideo from "../../../marketing/search-demo/final/vaulted-money-ai.mp4";
import aiDemoPoster from "@/assets/ai-demo-poster.webp";
import agentDemoVideo from "../../../marketing/search-demo/final/vaulted-money-agent.mp4";
import agentDemoPoster from "@/assets/agent-demo-poster.webp";
import apiDemoVideo from "../../../marketing/search-demo/final/vaulted-money-api.mp4";
import apiDemoPoster from "@/assets/api-demo-poster.webp";
import syncDemoVideo from "../../../marketing/search-demo/final/vaulted-money-sync.mp4";
import syncDemoPoster from "@/assets/sync-demo-poster.webp";
import billsDemoVideo from "../../../marketing/search-demo/final/vaulted-money-bills.mp4";
import billsDemoPoster from "@/assets/bills-demo-poster.webp";
import statementDemoVideo from "../../../marketing/search-demo/final/vaulted-money-statement.mp4";
import statementDemoPoster from "@/assets/statement-demo-poster.webp";
import { Button } from "@/components/ui/button";
import { DEMO_VIDEO_ATTRIBUTE, pauseOtherDemoVideos } from "@/utils/demoVideos";

interface DemoCard {
  id: string;
  title: string;
  body: string;
  /** Left out until the video exists; the card then says "Coming soon". */
  video?: string;
  poster?: string;
}

/**
 * A row of demo videos under the hero, one card per selling point, so all of
 * them can be browsed (a scrollable row on small screens, a grid from 1024px). A card is only its
 * poster until someone presses play: the video file is not fetched before
 * that (`preload="none"`).
 *
 * To add a video: import the MP4 from `marketing/search-demo/final/` and a
 * poster from `@/assets/`, then set `video` and `poster` on its card below.
 */
const HomeDemoCards = () => {
  const { t } = useTranslation();
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  // Cards whose play button was pressed; they show the browser's controls.
  const [started, setStarted] = useState<Record<string, boolean>>({});

  const cards: DemoCard[] = [
    // Newest features first.
    {
      id: "note",
      title: t("home.demos.note.title", {
        defaultValue: "Note it now, sort it later",
      }),
      body: t("home.demos.note.body", {
        defaultValue:
          "Just paid? Note the amount. The details can wait until you have a minute.",
      }),
      video: noteDemoVideo,
      poster: noteDemoPoster,
    },
    {
      id: "siri",
      title: t("home.demos.siri.title", {
        defaultValue: "Just ask",
      }),
      body: t("home.demos.siri.body", {
        defaultValue:
          "Ask Siri on your iPhone, fill in the form and save. Your books stay on your device.",
      }),
      video: siriDemoVideo,
      poster: siriDemoPoster,
    },
    {
      id: "terminal",
      title: t("home.demos.terminal.title", {
        defaultValue: "Your money from the terminal",
      }),
      body: t("home.demos.terminal.body", {
        defaultValue:
          "Short commands for Mac, Windows and Linux. The docs help you build them.",
      }),
      video: terminalDemoVideo,
      poster: terminalDemoPoster,
    },
    {
      id: "ahead",
      title: t("home.demos.ahead.title", {
        defaultValue: "See what's coming",
      }),
      body: t("home.demos.ahead.body", {
        defaultValue:
          "Next month's payments, with your balance after each one.",
      }),
      video: aheadDemoVideo,
      poster: aheadDemoPoster,
    },
    {
      id: "search",
      title: t("home.demos.search.title", { defaultValue: "Search" }),
      body: t("home.demos.search.body", {
        defaultValue: "Ask in plain English. No AI or cloud needed.",
      }),
      video: searchDemoVideo,
      poster: searchDemoPoster,
    },
    {
      id: "ai",
      title: t("home.demos.ai.title", { defaultValue: "AI, your call" }),
      body: t("home.demos.ai.body", {
        defaultValue: "AI stays off until you switch it on.",
      }),
      video: aiDemoVideo,
      poster: aiDemoPoster,
    },
    {
      // The translation keys keep their first name ("claude"); the card is
      // about any AI agent, shown with a model running on the computer.
      id: "claude",
      title: t("home.demos.claude.title", {
        defaultValue: "AI agent - Meet Ledger",
      }),
      body: t("home.demos.claude.body", {
        defaultValue:
          "A local LLM helps in importing years of transactions. One of many possibilities with AI.",
      }),
      video: agentDemoVideo,
      poster: agentDemoPoster,
    },
    {
      id: "api",
      title: t("home.demos.api.title", {
        defaultValue: "Your ledger, scriptable",
      }),
      body: t("home.demos.api.body", {
        defaultValue: "A documented API on your own computer.",
      }),
      video: apiDemoVideo,
      poster: apiDemoPoster,
    },
    {
      id: "sync",
      title: t("home.demos.sync.title", {
        defaultValue: "One ledger, two devices",
      }),
      body: t("home.demos.sync.body", {
        defaultValue: "Carry a ledger through a folder you choose.",
      }),
      video: syncDemoVideo,
      poster: syncDemoPoster,
    },
    {
      id: "bills",
      title: t("home.demos.bills.title", {
        defaultValue: "Bills in, transactions out",
      }),
      body: t("home.demos.bills.body", {
        defaultValue:
          "Scan a pile of bills on your device. Each bill stays attached.",
      }),
      video: billsDemoVideo,
      poster: billsDemoPoster,
    },
    {
      id: "statement",
      title: t("home.demos.statement.title", {
        defaultValue: "Statements in, transactions out",
      }),
      body: t("home.demos.statement.body", {
        defaultValue:
          "Import a bank statement PDF, even a password-protected one.",
      }),
      video: statementDemoVideo,
      poster: statementDemoPoster,
    },
  ];

  const play = (id: string) => {
    setStarted((previous) => ({ ...previous, [id]: true }));
    void videoRefs.current[id]?.play().catch(() => undefined);
  };

  return (
    <section
      id="demos"
      className="scroll-mt-24 border-b border-slate-200 px-4 py-8 dark:border-border sm:scroll-mt-28 sm:py-10"
    >
      <div className="mx-auto max-w-7xl">
        <h2 className="text-2xl font-bold tracking-normal text-[hsl(var(--brand-accent-text))] sm:text-3xl dark:text-[hsl(var(--brand-accent-soft))]">
          {t("home.demos.title", { defaultValue: "See it in action" })}
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">
          {t("home.demos.intro", {
            defaultValue:
              "Short videos of the real app. Nothing loads until you press play.",
          })}
        </p>

        {/* A scrolling row on phones and tablets; from 1024px a grid, so the
            last video is never hidden off the edge. */}
        <ul className="-mx-4 mt-5 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-3 lg:mx-0 lg:grid lg:snap-none lg:grid-cols-3 lg:overflow-visible lg:px-0 lg:pb-0">
          {cards.map((card) => (
            <li
              key={card.id}
              className="w-[78%] shrink-0 snap-start sm:w-[46%] lg:w-auto lg:min-w-0"
            >
              <div className="relative overflow-hidden rounded-xl border border-slate-300 bg-slate-950 shadow-md shadow-slate-950/10 dark:border-slate-600 dark:shadow-black/30">
                {card.video ? (
                  <>
                    <video
                      ref={(element) => {
                        videoRefs.current[card.id] = element;
                      }}
                      {...{ [DEMO_VIDEO_ATTRIBUTE]: "" }}
                      className="aspect-video w-full bg-slate-950 object-cover"
                      src={card.video}
                      poster={card.poster}
                      aria-label={card.title}
                      preload="none"
                      playsInline
                      controls={Boolean(started[card.id])}
                      onPlay={(event) =>
                        pauseOtherDemoVideos(event.currentTarget)
                      }
                    />
                    {!started[card.id] && (
                      <button
                        type="button"
                        onClick={() => play(card.id)}
                        aria-label={t("home.demos.play", {
                          title: card.title,
                          defaultValue: "Play video: {{title}}",
                        })}
                        className="absolute inset-0 flex items-center justify-center bg-slate-950/35 transition-colors hover:bg-slate-950/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
                      >
                        <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/60 bg-slate-950/80 text-white shadow-lg">
                          <Play className="ml-0.5 h-6 w-6" aria-hidden />
                        </span>
                      </button>
                    )}
                  </>
                ) : (
                  <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 bg-[radial-gradient(ellipse_at_40%_30%,#1b2c4a_0%,#0a1020_75%)] text-slate-200">
                    <Clock className="h-6 w-6" aria-hidden />
                    <span className="rounded-md border border-slate-400/60 px-2.5 py-1 text-xs font-semibold">
                      {t("home.demos.comingSoon", {
                        defaultValue: "Coming soon",
                      })}
                    </span>
                  </div>
                )}
              </div>
              <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-slate-100">
                {card.title}
              </h3>
              <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
                {card.body}
              </p>
            </li>
          ))}
          {/* The last slot of the three-column grid: a way in, instead of an
              empty cell. */}
          <li className="w-[78%] shrink-0 snap-start sm:w-[46%] lg:w-auto lg:min-w-0">
            <div className="flex aspect-video w-full flex-col items-start justify-center gap-3 rounded-xl border border-slate-300 bg-slate-50 p-5 dark:border-slate-600 dark:bg-slate-900/60">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {t("home.demos.tryDemo.title", {
                  defaultValue: "Try it yourself",
                })}
              </h3>
              <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
                {t("home.demos.tryDemo.body", {
                  defaultValue:
                    "Open a ledger full of demo data. Nothing leaves your device.",
                })}
              </p>
              <Button
                asChild
                className="h-auto min-h-11 whitespace-normal rounded-md px-4 py-2 text-left"
              >
                <Link to="/ledgers?demo=1">
                  {t("home.hero.tryDemo", {
                    defaultValue: "Try it with demo data",
                  })}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </Button>
            </div>
          </li>
        </ul>

        {/* A plain link, not an embedded player: YouTube sets no cookies on
            this site until someone chooses to go there. */}
        <p className="mt-4 text-sm">
          <a
            href="https://www.youtube.com/playlist?list=PLPfgQfQ1__k8"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-[hsl(var(--brand-accent-text))] underline-offset-4 hover:underline dark:text-[hsl(var(--brand-accent-soft))]"
          >
            {t("home.demos.playlist", {
              defaultValue: "Watch all the demos on YouTube",
            })}
            <ExternalLink className="h-4 w-4" aria-hidden />
          </a>
        </p>
      </div>
    </section>
  );
};

export default HomeDemoCards;
