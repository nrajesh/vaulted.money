import type { CSSProperties, ReactNode } from "react";

/** The chart's numbers as text, for screen readers. */
export interface ChartTable {
  headers: string[];
  rows: (string | number)[][];
}

/**
 * Gives a chart one plain-language name for screen readers. Without it a chart
 * is read out as its tick labels ("05 07 09 10…") and, with Recharts'
 * keyboard layer on, takes a tab stop that leads nowhere. Pair it with
 * `accessibilityLayer={false}` on the chart.
 *
 * The picture itself is hidden from screen readers (that is what `role="img"`
 * does), so pass `table` with the same numbers: it is read as a table beside
 * the chart and never shown.
 */
export function ChartFigure({
  label,
  table,
  className,
  style,
  children,
}: {
  label: string;
  table?: ChartTable;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <>
      <div role="img" aria-label={label} className={className} style={style}>
        {children}
      </div>
      {table && (
        // The wrapper, not the table, is `sr-only`: a table ignores the
        // 1px width and clipping of `sr-only`, so it kept its own width
        // (about 845px) and stretched the whole page on phones.
        <div className="sr-only">
          <table>
            <caption>{label}</caption>
            <thead>
              <tr>
                {table.headers.map((header) => (
                  <th key={header} scope="col">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, index) => (
                <tr key={index}>
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
