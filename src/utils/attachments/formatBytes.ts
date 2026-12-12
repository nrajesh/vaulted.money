/** "320 KB", "4.2 MB": sizes shown next to attachments, in the UI language. */
export const formatBytes = (bytes: number, locale?: string): string => {
  const format = (value: number, unit: string, digits: number) =>
    `${new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(value)} ${unit}`;
  if (bytes < 1024) return format(bytes, "B", 0);
  if (bytes < 1024 * 1024) return format(bytes / 1024, "KB", 0);
  return format(bytes / (1024 * 1024), "MB", 1);
};
