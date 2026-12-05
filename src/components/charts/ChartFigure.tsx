import type { CSSProperties, ReactNode } from "react";

/**
 * Gives a chart one plain-language name for screen readers. Without it a chart
 * is read out as its tick labels ("05 07 09 10…") and, with Recharts'
 * keyboard layer on, takes a tab stop that leads nowhere. Pair it with
 * `accessibilityLayer={false}` on the chart and keep the numbers available
 * elsewhere (a table, a list, or the card's text).
 */
export function ChartFigure({
  label,
  className,
  style,
  children,
}: {
  label: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <div role="img" aria-label={label} className={className} style={style}>
      {children}
    </div>
  );
}
