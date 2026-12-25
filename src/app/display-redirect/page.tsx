import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSettings } from "@/lib/settings";
import { siteFromHeaders, slugFromDisplayPath } from "@/lib/url";

// proxy.ts sends every request on the display domain here.
export default async function DisplayRedirectPage({
  searchParams,
}: PageProps<"/display-redirect">) {
  const { path } = await searchParams;
  const settings = await getSettings();
  const site = siteFromHeaders(await headers());

  const slug = typeof path === "string" ? slugFromDisplayPath(path) : null;
  redirect(`${site.protocol}://${settings.mainDomain || site.host}/${slug ? `d/${slug}` : ""}`);
}
