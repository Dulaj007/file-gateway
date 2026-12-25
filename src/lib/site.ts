import { headers } from "next/headers";
import { getSettings } from "@/lib/settings";
import type { Setting } from "@/generated/prisma/client";

export type SiteRole = "main" | "article1" | "article2" | "middle" | "display" | "unknown";

// MAIN is checked first. If a domain is entered twice by mistake, the dashboard
// where that can be corrected has to stay reachable.
export function siteRoleForHost(rawHost: string, settings: Setting): SiteRole {
  const host = rawHost.toLowerCase();
  if (!host) return "unknown"; // must not match a domain that is not set up ("")
  if (host === settings.mainDomain) return "main";
  if (host === settings.article1Domain) return "article1";
  if (host === settings.article2Domain) return "article2";
  if (host === settings.middleDomain) return "middle";
  if (host === settings.displayDomain) return "display";
  return "unknown";
}

// For Server Components. proxy.ts matches against the raw request itself.
export async function getCurrentSiteRole(): Promise<SiteRole> {
  const host = (await headers()).get("host") ?? "";
  return siteRoleForHost(host, await getSettings());
}
