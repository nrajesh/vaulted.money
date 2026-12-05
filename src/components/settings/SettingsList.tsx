import * as React from "react";
import { Link } from "react-router-dom";
import { ChevronRight, type LucideIcon } from "lucide-react";
import {
  ThemedCard,
  ThemedCardDescription,
  ThemedCardHeader,
  ThemedCardTitle,
} from "@/components/ThemedCard";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/**
 * Settings as one list. Every setting is a row: its name and a line of help on
 * the left, its control on the right. A row wraps instead of squeezing: when
 * the control does not fit beside the text (a phone, or Larger text) it drops
 * underneath, so no label or button is ever cut off.
 *
 * Settings and the cards that sit on it (App lock, Quick hide) are built from
 * these parts only, so a new setting looks like the rest without new CSS.
 */

interface SettingsGroupProps {
  /** Heading of the group. Leave out for a group that is a single row. */
  title?: React.ReactNode;
  icon?: LucideIcon;
  description?: React.ReactNode;
  id?: string;
  className?: string;
  children: React.ReactNode;
}

/** One card holding related rows, separated by thin lines. */
export const SettingsGroup = ({
  title,
  icon: Icon,
  description,
  id,
  className,
  children,
}: SettingsGroupProps) => (
  <ThemedCard id={id} className={className}>
    {title && (
      <ThemedCardHeader className="px-4 py-4 sm:px-6">
        <ThemedCardTitle className="flex items-center gap-2 text-base">
          {Icon && (
            <Icon
              className="h-5 w-5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          )}
          <span className="min-w-0 break-words">{title}</span>
        </ThemedCardTitle>
        {description && (
          <ThemedCardDescription>{description}</ThemedCardDescription>
        )}
      </ThemedCardHeader>
    )}
    {/* A line above every row but the first (not divide-y, which would leave
        a stray line when the last row is hidden at some widths). */}
    <div className="[&>*+*]:border-t [&>*+*]:border-border">{children}</div>
  </ThemedCard>
);

interface SettingsRowProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: LucideIcon;
  /** Id of the control, so the title labels it for screen readers. */
  htmlFor?: string;
  /**
   * The control (switch, select, button). Pass a function to receive the id of
   * the help text for `aria-describedby`.
   */
  control?:
    | React.ReactNode
    | ((props: { descriptionId: string | undefined }) => React.ReactNode);
  /** Extra content under the row, as wide as the row (a warning, a panel). */
  children?: React.ReactNode;
  className?: string;
}

const ROW_PADDING = "px-4 py-4 sm:px-6";

export const SettingsRow = ({
  title,
  description,
  icon: Icon,
  htmlFor,
  control,
  children,
  className,
}: SettingsRowProps) => {
  const baseId = React.useId();
  const descriptionId = description ? `${baseId}-help` : undefined;
  const titleClass = "break-words text-sm font-medium leading-snug";
  return (
    <div className={cn(ROW_PADDING, "space-y-3", className)}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-1 basis-[9rem] items-start gap-3">
          {Icon && (
            <Icon
              className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          )}
          <div className="min-w-0 space-y-1">
            {htmlFor ? (
              <Label htmlFor={htmlFor} className={titleClass}>
                {title}
              </Label>
            ) : (
              <p className={titleClass}>{title}</p>
            )}
            {description && (
              <p
                id={descriptionId}
                className="break-words text-sm text-muted-foreground"
              >
                {description}
              </p>
            )}
          </div>
        </div>
        {control && (
          <div className="flex max-w-full flex-wrap items-center gap-2">
            {typeof control === "function"
              ? control({ descriptionId })
              : control}
          </div>
        )}
      </div>
      {children}
    </div>
  );
};

/** A row that is a link to another page. The whole row is the tap target. */
export const SettingsLinkRow = ({
  to,
  icon: Icon,
  children,
}: {
  to: string;
  icon?: LucideIcon;
  children: React.ReactNode;
}) => (
  <Link
    to={to}
    className={cn(
      ROW_PADDING,
      "flex min-h-11 items-center gap-3 text-sm font-medium transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
    )}
  >
    {Icon && (
      <Icon
        className="h-5 w-5 shrink-0 text-muted-foreground"
        aria-hidden="true"
      />
    )}
    <span className="min-w-0 flex-1 break-words">{children}</span>
    <ChevronRight
      className="h-4 w-4 shrink-0 text-muted-foreground"
      aria-hidden="true"
    />
  </Link>
);

/** Small print under the rows of a group. */
export const SettingsNote = ({ children }: { children: React.ReactNode }) => (
  <p className={cn(ROW_PADDING, "break-words text-sm text-muted-foreground")}>
    {children}
  </p>
);
