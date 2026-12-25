import { cache } from "react";
import { notFound } from "next/navigation";
import type { ArticleSiteKey } from "@/lib/articles";
import { articleDomain } from "@/lib/articles";
import { getSettings } from "@/lib/settings";
import { getCurrentSiteRole } from "@/lib/site";

// The article site that is asked for right now. On any other domain its pages do
// not exist.
export const getBlog = cache(async (): Promise<{ key: ArticleSiteKey; name: string }> => {
  const key = await getCurrentSiteRole();
  if (key !== "article1" && key !== "article2") notFound();
  const settings = await getSettings();
  const name = key === "article1" ? settings.article1Name : settings.article2Name;
  return { key, name: name || articleDomain(key, settings) };
});

export function readingMinutes(markdown: string): number {
  return Math.max(1, Math.round(markdown.split(/\s+/).length / 220));
}
