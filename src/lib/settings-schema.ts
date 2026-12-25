import { z } from "zod";
import { EXPIRIES } from "@/lib/expiry";
import { parseHost } from "@/lib/host";
import type { Setting } from "@/generated/prisma/client";

const text = (max: number) => z.string().trim().max(max, `At most ${max} characters.`);
const imageUrl = z.union(
  [z.literal(""), z.url({ protocol: /^https?$/ })],
  "Enter a full address that starts with https://."
);
const count = z.number("Enter a number.").int("Enter a whole number.");
const bytes = count.positive("Must be more than 0.").max(Number.MAX_SAFE_INTEGER);
const seconds = count.min(0, "Cannot be less than 0.").max(600, "At most 600 seconds.");

const host = z.string().transform((value, context) => {
  const parsed = parseHost(value);
  if (parsed !== null) return parsed;
  context.addIssue({ code: "custom", message: "Enter a domain such as files.example.com." });
  return z.NEVER;
});

// First parts of addresses that already lead somewhere.
const TAKEN = new Set([
  "_next",
  "api",
  "article",
  "contact",
  "d",
  "display-redirect",
  "dl",
  "dmca",
  "privacy",
  "report",
  "route-not-available",
  "terms",
]);

export const settingsSchema = z
  .object({
    siteName: text(60).min(1, "The site needs a name."),
    siteTagline: text(160),
    metaTitle: text(120),
    metaDescription: text(300),
    ogImageUrl: imageUrl,
    faviconUrl: imageUrl,
    themeDefault: z.enum(["light", "dark", "system"]),
    accentColor: z
      .string()
      .regex(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i, "Enter a color such as #1f7a5c."),

    contactEmail: z.union([z.literal(""), z.email()], "Enter an e-mail address."),

    storageCapBytes: bytes,
    imageMaxBytes: bytes,
    videoMaxBytes: bytes,
    zipMaxBytes: bytes,
    ipDailyMaxUploads: count.positive("Must be more than 0.").max(100_000),
    ipDailyMaxBytes: bytes,
    bandwidthLimitKBps: count.min(0, "Cannot be less than 0.").max(10_000_000),
    timerStartSeconds: seconds,
    timerArticleSeconds: seconds,
    timerFinalSeconds: seconds,
    defaultExpiry: z.enum(EXPIRIES),
    articleHops: z.union([z.literal(1), z.literal(2)]),
    logRetentionDays: count.min(30, "At least 30 days.").max(730, "At most 730 days."),

    mainDomain: host,
    article1Domain: host,
    article2Domain: host,
    middleDomain: host,
    article1Name: text(60),
    article2Name: text(60),
    displayDomain: host.nullable().transform((value) => value || null),
    adminSecretPath: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9_-]{4,64}$/, "4 to 64 letters, numbers, hyphens or underscores.")
      .refine((path) => !TAKEN.has(path.toLowerCase()), "This address is already in use."),
  })
  .partial();

export type SettingsInput = z.output<typeof settingsSchema>;
export type FieldErrors = Partial<Record<string, string>>;

export function fieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const { path, message } of error.issues) errors[String(path[0])] ??= message;
  return errors;
}

const DOMAINS = [
  ["mainDomain", "main domain"],
  ["article1Domain", "domain of article site 1"],
  ["article2Domain", "domain of article site 2"],
  ["middleDomain", "gateway domain"],
  ["displayDomain", "short link domain"],
] as const;

// Each domain stands for one part of the flow. Entered twice, one of the two parts
// would be unreachable, and for the dashboard's own address that would be the
// dashboard.
export function domainErrors(
  current: Setting,
  change: SettingsInput,
  requestHost: string
): FieldErrors {
  const next = { ...current, ...change };
  const errors: FieldErrors = {};
  for (const [key] of DOMAINS) {
    if (!next[key] || change[key] === undefined) continue;
    const twin = DOMAINS.find(([other]) => other !== key && next[other] === next[key]);
    if (twin) errors[key] = `Already in use as the ${twin[1]}.`;
    else if (key !== "mainDomain" && key !== "middleDomain" && next[key] === requestHost) {
      errors[key] = "You are using this address for the dashboard right now.";
    }
  }
  return errors;
}
