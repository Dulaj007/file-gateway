import { articleDomain, readyArticleSites, type ArticleSiteKey } from "@/lib/articles";
import { db } from "@/lib/db";
import { getDiskFreeBytes, getStorageUsedBytes } from "@/lib/storage";
import type { Setting } from "@/generated/prisma/client";

export type DayCount = { day: string; count: number };

const DAY_MS = 24 * 60 * 60 * 1000;
const DAYS = 30;

// One entry for each of the last 30 days (UTC), also for those without any event.
async function countPerDay(action: "upload" | "download", now: Date): Promise<DayCount[]> {
  const days = Array.from({ length: DAYS }, (_, index) =>
    new Date(now.getTime() - (DAYS - 1 - index) * DAY_MS).toISOString().slice(0, 10)
  );
  // Dates are stored as ISO text, so the first ten characters are the day.
  const rows = await db.$queryRaw<{ day: string; count: bigint | number }[]>`
    SELECT substr("createdAt", 1, 10) AS "day", COUNT(*) AS "count"
    FROM "AuditLog"
    WHERE "action" = ${action} AND substr("createdAt", 1, 10) >= ${days[0]}
    GROUP BY 1`;
  const counts = new Map(rows.map(({ day, count }) => [day, Number(count)]));
  return days.map((day) => ({ day, count: counts.get(day) ?? 0 }));
}

export async function getStats(settings: Setting, now = new Date()) {
  const notExpired = { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] };
  const [used, diskFree, total, active, uploads, downloads, popular] = await Promise.all([
    getStorageUsedBytes(db),
    getDiskFreeBytes().catch(() => null),
    db.fileItem.count(),
    db.fileItem.count({ where: { downloadEnabled: true, ...notExpired } }),
    countPerDay("upload", now),
    countPerDay("download", now),
    db.fileItem.findMany({
      where: { downloadCount: { gt: 0 } },
      orderBy: { downloadCount: "desc" },
      take: 5,
      select: { id: true, originalName: true, publicSlug: true, downloadCount: true },
    }),
  ]);
  return {
    usedBytes: Number(used),
    capBytes: Number(settings.storageCapBytes),
    diskFreeBytes: diskFree === null ? null : Number(diskFree),
    files: { total, active },
    uploads,
    downloads,
    popular,
  };
}

export type SetupNote = { text: string; page: "domains" | "articles" | "settings" };

// What keeps the site from working as it was set up. Nothing of this stops a
// visitor, which is why nobody would notice it.
export async function getSetupNotes(settings: Setting): Promise<SetupNote[]> {
  const notes: SetupNote[] = [];
  if (!settings.mainDomain) {
    notes.push({
      page: "domains",
      text: "No main domain is set. Links use whatever address the site was opened with.",
    });
  }
  const ready = await readyArticleSites(settings);
  const wanted: ArticleSiteKey[] =
    settings.articleHops === 1 ? ["article1"] : ["article1", "article2"];
  for (const site of wanted.filter((key) => !ready.includes(key))) {
    const name = site === "article1" ? "Article site 1" : "Article site 2";
    notes.push(
      articleDomain(site, settings)
        ? { page: "articles", text: `${name} has no active article, so visitors skip it.` }
        : { page: "domains", text: `${name} has no domain, so visitors skip it.` }
    );
  }
  return notes;
}
