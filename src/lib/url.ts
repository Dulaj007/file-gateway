export type RequestSite = { protocol: string; host: string };

// `request.url` holds the address the app listens on, not the one the visitor
// typed. Behind a reverse proxy the latter is only found in the headers.
export function siteFromHeaders(headers: Headers): RequestSite {
  const forwarded = headers.get("x-forwarded-proto")?.split(",")[0].trim();
  const protocol =
    forwarded === "http" || forwarded === "https"
      ? forwarded
      : process.env.NODE_ENV === "production"
        ? "https"
        : "http";
  return { protocol, host: (headers.get("host") ?? "").toLowerCase() };
}

// The link an uploader shares. On the display domain the slug alone is enough,
// everywhere else the start page lives under /d/.
export function buildDisplayLink(
  site: RequestSite,
  settings: { displayDomain: string | null; mainDomain: string },
  publicSlug: string
): string {
  if (settings.displayDomain) return `${site.protocol}://${settings.displayDomain}/${publicSlug}`;
  return `${site.protocol}://${settings.mainDomain || site.host}/d/${publicSlug}`;
}

// The other direction. Links made by earlier versions carry the /d/ on the
// display domain too, so both forms are read.
export function slugFromDisplayPath(path: string): string | null {
  return /^\/(?:d\/)?([A-Za-z0-9_-]{6,64})\/?$/.exec(path)?.[1] ?? null;
}
