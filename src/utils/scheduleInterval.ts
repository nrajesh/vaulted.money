export interface Interval {
  value: string;
  unit: string;
}

const NAMED: Record<string, string> = {
  Daily: "1d",
  Weekly: "1w",
  "Bi-Weekly": "2w",
  Monthly: "1m",
  Quarterly: "3m",
  Yearly: "1y",
};

/** A stored frequency ("3m", "Monthly") as a number and a unit. */
export const readInterval = (frequency?: string): Interval => {
  const match = (NAMED[frequency ?? ""] ?? frequency ?? "").match(
    /^(\d+)([dwmy])$/,
  );
  return match
    ? { value: match[1], unit: match[2] }
    : { value: "1", unit: "m" };
};
