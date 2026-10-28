import type { MetadataRoute } from "next";
import { getCurrentSiteRole } from "@/lib/site";

// The path of the dashboard is not listed on purpose: this file is public.
export default async function robots(): Promise<MetadataRoute.Robots> {
  const role = await getCurrentSiteRole();
  const isArticleSite = role === "article1" || role === "article2";
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: isArticleSite ? "/api/" : ["/api/", "/d/", "/dl/"],
    },
  };
}
