import { useTranslation } from "react-i18next";
import pocketDeskFilm from "../../../marketing/showreel/final/vaulted-money-pocket-desk.mp4";
import pocketDeskPoster from "@/assets/pocket-desk-poster.webp";
import DemoVideo from "./DemoVideo";

/**
 * Opens "How it differs": which app to reach for, and a short film of it.
 * Phones also sort categories with a cloud AI key, so the words name what
 * only the desktop app does (agents, AI on the computer, scripts), not "AI".
 */
export const PocketAndDesk = () => {
  const { t } = useTranslation();
  const everyDay = t("home.differences.pocketTitle", {
    defaultValue: "Phone for every day.",
  });
  const bigIdeas = t("home.differences.deskTitle", {
    defaultValue: "Desktop for big ideas.",
  });

  return (
    <div className="mb-8 grid items-center gap-6 lg:grid-cols-2 lg:gap-10">
      <div className="min-w-0">
        <h3 className="text-2xl font-bold tracking-normal text-slate-900 sm:text-3xl dark:text-slate-50">
          <span className="block">{everyDay}</span>
          <span className="block">{bigIdeas}</span>
        </h3>
        <p className="mt-3 max-w-xl text-base leading-7 text-slate-700 dark:text-slate-300">
          {t("home.differences.pocketDeskDescription", {
            defaultValue:
              "Add and check on the go. Connect AI agents, run AI on your own computer and write scripts from your desk.",
          })}
        </p>
      </div>
      <div className="relative min-w-0 overflow-hidden rounded-xl border border-slate-300 bg-slate-950 shadow-md shadow-slate-950/10 dark:border-slate-600 dark:shadow-black/30">
        <DemoVideo
          title={t("home.differences.pocketDeskVideo", {
            defaultValue: "Phone or desktop, in 30 seconds",
          })}
          video={pocketDeskFilm}
          poster={pocketDeskPoster}
        />
      </div>
    </div>
  );
};
