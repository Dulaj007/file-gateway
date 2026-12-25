const UNITS = ["B", "KB", "MB", "GB", "TB"] as const;

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 B";

  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), UNITS.length - 1);
  const value = bytes / 1024 ** exponent;
  const precision = exponent === 0 || value >= 100 ? 0 : 1;

  return `${value.toFixed(precision).replace(/\.0$/, "")} ${UNITS[exponent]}`;
}

type DateInput = Date | string | number;

// A fixed locale, so that server and browser write the same text.
const DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const DATE_TIME = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export const formatDate = (date: DateInput) => DATE.format(new Date(date));
export const formatDateTime = (date: DateInput) => DATE_TIME.format(new Date(date));
