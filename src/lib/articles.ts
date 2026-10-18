import { db } from "@/lib/db";
import type { Setting } from "@/generated/prisma/client";

export type ArticleSiteKey = "article1" | "article2";

export function articleDomain(site: ArticleSiteKey, settings: Setting): string {
  return site === "article1" ? settings.article1Domain : settings.article2Domain;
}

export async function pickRandomActiveArticleSlug(siteKey: ArticleSiteKey): Promise<string | null> {
  const articles = await db.articlePage.findMany({
    where: { siteKey, active: true },
    select: { slug: true },
  });
  if (articles.length === 0) return null;
  return articles[Math.floor(Math.random() * articles.length)].slug;
}

// The article sites a visitor can be sent to right now. A site without a domain
// or without an active article is left out: a gap in the configuration should
// cost a page view, not break every link that was ever shared.
export async function readyArticleSites(settings: Setting): Promise<ArticleSiteKey[]> {
  const wanted: ArticleSiteKey[] =
    settings.articleHops === 1 ? ["article1"] : ["article1", "article2"];
  const active = await db.articlePage.groupBy({ by: ["siteKey"], where: { active: true } });
  const withArticles = new Set(active.map((group) => group.siteKey));
  return wanted.filter((site) => articleDomain(site, settings) && withArticles.has(site));
}
