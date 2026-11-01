import { cache } from "react";
import { db } from "@/lib/db";
import type { Setting } from "@/generated/prisma/client";

// Read from the database for every request, and shared by everything that takes
// part in rendering one page. It must not be kept any longer: Next.js gives every
// route its own copy of this module, so a cache in memory would show old settings
// in some places after a change in the dashboard.
// The row is created from the environment when the app runs for the first time.
export const getSettings = cache(async (): Promise<Setting> => {
  const existing = await db.setting.findUnique({ where: { id: 1 } });
  if (existing) return existing;

  return db.setting.upsert({
    where: { id: 1 },
    create: {
      id: 1,
      mainDomain: process.env.MAIN_DOMAIN ?? "",
      article1Domain: process.env.ARTICLE1_DOMAIN ?? "",
      article2Domain: process.env.ARTICLE2_DOMAIN ?? "",
      middleDomain: process.env.MIDDLE_DOMAIN ?? "",
      displayDomain: process.env.DISPLAY_DOMAIN || null,
      adminSecretPath: process.env.ADMIN_SECRET_PATH ?? "admin",
    },
    update: {},
  });
});

// Setting's byte-count fields are Prisma BigInt, which JSON.stringify can't
// serialize on its own — see the identical note on serializeFile in
// lib/files.ts. Number() is safe: these are admin-entered limits, not
// arbitrary data, and stay far below Number.MAX_SAFE_INTEGER in practice.
export function serializeSettings(settings: Setting) {
  return {
    siteName: settings.siteName,
    siteTagline: settings.siteTagline,
    metaTitle: settings.metaTitle,
    metaDescription: settings.metaDescription,
    ogImageUrl: settings.ogImageUrl,
    faviconUrl: settings.faviconUrl,
    themeDefault: settings.themeDefault,
    accentColor: settings.accentColor,
    contactEmail: settings.contactEmail,
    storageCapBytes: Number(settings.storageCapBytes),
    imageMaxBytes: Number(settings.imageMaxBytes),
    videoMaxBytes: Number(settings.videoMaxBytes),
    zipMaxBytes: Number(settings.zipMaxBytes),
    ipDailyMaxUploads: settings.ipDailyMaxUploads,
    ipDailyMaxBytes: Number(settings.ipDailyMaxBytes),
    bandwidthLimitKBps: settings.bandwidthLimitKBps,
    timerStartSeconds: settings.timerStartSeconds,
    timerArticleSeconds: settings.timerArticleSeconds,
    timerFinalSeconds: settings.timerFinalSeconds,
    defaultExpiry: settings.defaultExpiry,
    articleHops: settings.articleHops,
    logRetentionDays: settings.logRetentionDays,
    mainDomain: settings.mainDomain,
    article1Domain: settings.article1Domain,
    article2Domain: settings.article2Domain,
    middleDomain: settings.middleDomain,
    displayDomain: settings.displayDomain,
    article1Name: settings.article1Name,
    article2Name: settings.article2Name,
    adminSecretPath: settings.adminSecretPath,
  };
}

export type SerializedSettings = ReturnType<typeof serializeSettings>;
