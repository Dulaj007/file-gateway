const DAY_MS = 24 * 60 * 60 * 1000;

export const EXPIRIES = ["1d", "7d", "30d", "never"] as const;
export type Expiry = (typeof EXPIRIES)[number];

const DAYS: Record<Expiry, number> = { "1d": 1, "7d": 7, "30d": 30, never: Infinity };

// `defaultExpiry` is set by the admin, not by a visitor. An unknown value means
// that the data is damaged, so this throws instead of quietly picking a duration.
function days(expiry: string): number {
  if (!Object.hasOwn(DAYS, expiry)) throw new Error(`Unknown expiry duration: "${expiry}"`);
  return DAYS[expiry as Expiry];
}

export function computeExpiresAt(expiry: string, now: Date = new Date()): Date | null {
  const count = days(expiry);
  return count === Infinity ? null : new Date(now.getTime() + count * DAY_MS);
}

// What an uploader may choose: the time set in the dashboard or less.
export function expiryChoices(longest: string): Expiry[] {
  const limit = days(longest);
  return EXPIRIES.filter((expiry) => DAYS[expiry] <= limit);
}
