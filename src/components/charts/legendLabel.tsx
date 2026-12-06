import type { ReactNode } from "react";

/**
 * Text for a chart legend entry. Recharts paints legend text in the series
 * colour, which fell to 1.7:1 on white for the pale ones (and 2.2:1 on the
 * Reports bars). The colour belongs on the chip beside the text, so the text
 * itself uses the page's own text colour in both themes.
 */
export const legendLabel =
  (fontSize: string) =>
  (value: ReactNode): ReactNode => (
    <span className="text-foreground" style={{ fontSize }}>
      {value}
    </span>
  );
