import { Info } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

/**
 * A small (i) button that shows a line of help. A popover rather than a
 * tooltip, so it opens on a tap as well as a click.
 */
export const InfoTip = ({ label, text }: { label: string; text: string }) => (
  <Popover>
    <PopoverTrigger asChild>
      <button
        type="button"
        aria-label={label}
        className="touch-target inline-flex shrink-0 items-center justify-center rounded-full text-slate-600 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-slate-300 dark:hover:text-white"
      >
        <Info className="h-4 w-4" aria-hidden="true" />
      </button>
    </PopoverTrigger>
    <PopoverContent className="max-w-xs text-sm">{text}</PopoverContent>
  </Popover>
);
