import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ChevronsRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** How far the thumb must travel before letting go counts as a yes. */
const CONFIRM_AT = 0.98;
/** One arrow key press moves the thumb this far. */
const KEY_STEP = 0.25;

/**
 * A "slide to confirm" control, like the emergency call slider on a phone: for
 * an action that must never happen by accident. A tap or a short drag does
 * nothing and the thumb springs back. It is also a slider for the keyboard and
 * screen readers: arrow keys move it, and it confirms when it reaches the end,
 * so a gesture is never the only way.
 */
export const SlideToConfirm = ({
  label,
  onConfirm,
  disabled = false,
  describedBy,
  className,
}: {
  /** What sliding does, also read by screen readers. */
  label: string;
  onConfirm: () => void;
  disabled?: boolean;
  /** Id of an element that explains how to use it with a keyboard. */
  describedBy?: string;
  className?: string;
}) => {
  const track = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; start: number; travel: number } | null>(
    null,
  );
  const [progress, setProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [done, setDone] = useState(false);

  const finish = (value: number) => {
    if (done) return;
    if (value >= CONFIRM_AT) {
      setProgress(1);
      setDone(true);
      onConfirm();
    } else {
      setProgress(0);
    }
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled || done) return;
    const trackWidth = track.current?.getBoundingClientRect().width ?? 0;
    const thumbWidth = thumb.current?.getBoundingClientRect().width ?? 0;
    drag.current = {
      x: event.clientX,
      start: progress,
      travel: trackWidth - thumbWidth,
    };
    setDragging(true);
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current || current.travel <= 0) return;
    const next = current.start + (event.clientX - current.x) / current.travel;
    setProgress(Math.min(1, Math.max(0, next)));
  };

  const onPointerEnd = () => {
    if (!drag.current) return;
    drag.current = null;
    setDragging(false);
    finish(progress);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled || done) return;
    const move = (to: number) => {
      event.preventDefault();
      const value = Math.min(1, Math.max(0, to));
      setProgress(value);
      if (value >= 1) finish(1);
    };
    if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      move(progress + KEY_STEP);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      move(progress - KEY_STEP);
    } else if (event.key === "Home") {
      move(0);
    } else if (event.key === "End") {
      move(1);
    }
  };

  return (
    <div
      ref={track}
      className={cn(
        "relative flex h-12 select-none items-center justify-center overflow-hidden rounded-full bg-red-100 text-sm font-medium text-red-800 dark:bg-red-950/60 dark:text-red-200",
        disabled && "pointer-events-none",
        className,
      )}
    >
      <span aria-hidden="true" className="px-14 text-center">
        {label}
      </span>
      <div
        ref={thumb}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-describedby={describedBy}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
        aria-disabled={disabled || undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onKeyDown={onKeyDown}
        style={{
          left: `calc((100% - 3rem) * ${progress})`,
          touchAction: "none",
        }}
        className={cn(
          "absolute top-0 flex h-12 w-12 cursor-grab items-center justify-center rounded-full bg-red-600 text-white outline-none dark:bg-red-500 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:cursor-grabbing",
          !dragging &&
            "transition-[left] duration-200 motion-reduce:transition-none",
        )}
      >
        <ChevronsRight className="h-5 w-5" aria-hidden="true" />
      </div>
    </div>
  );
};
