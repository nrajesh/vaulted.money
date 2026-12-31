import { useRef, useState } from "react";
import { Play } from "lucide-react";
import { useTranslation } from "react-i18next";
import { DEMO_VIDEO_ATTRIBUTE, pauseOtherDemoVideos } from "@/utils/demoVideos";

interface DemoVideoProps {
  title: string;
  video: string;
  poster?: string;
}

/**
 * A homepage video that is only its poster until someone presses play: the
 * file is not fetched before that (`preload="none"`).
 */
const DemoVideo = ({ title, video, poster }: DemoVideoProps) => {
  const { t } = useTranslation();
  const videoRef = useRef<HTMLVideoElement>(null);
  // Once the play button was pressed, the browser's own controls take over.
  const [started, setStarted] = useState(false);

  const play = () => {
    setStarted(true);
    void videoRef.current?.play().catch(() => undefined);
  };

  return (
    <>
      <video
        ref={videoRef}
        {...{ [DEMO_VIDEO_ATTRIBUTE]: "" }}
        className="aspect-video w-full bg-slate-950 object-cover"
        src={video}
        poster={poster}
        aria-label={title}
        preload="none"
        playsInline
        controls={started}
        onPlay={(event) => pauseOtherDemoVideos(event.currentTarget)}
      />
      {!started && (
        <button
          type="button"
          onClick={play}
          aria-label={t("home.demos.play", {
            title,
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
  );
};

export default DemoVideo;
