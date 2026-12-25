import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSettings } from "@/lib/settings";
import { siteRoleForHost } from "@/lib/site";
import { siteFromHeaders } from "@/lib/url";

// A fresh nonce per request lets script-src stay strict (no 'unsafe-inline')
// while still allowing Next's own framework/page scripts and next-themes'
// inline no-flash script — both read this automatically once it's threaded
// through (see withSecurityHeaders below, and ThemeProvider's `nonce` prop
// in layout.tsx). 'strict-dynamic' is Next's own documented recommendation
// for this pattern: browsers that support it then trust any script the
// nonce'd scripts themselves load (e.g. Next's route-chunk loading).
function buildCsp(nonce: string, secure: boolean): string {
  const isDev = process.env.NODE_ENV === "development";
  return `
    default-src 'self';
    script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""};
    style-src 'self' 'unsafe-inline';
    img-src 'self' https: data:;
    font-src 'self';
    object-src 'none';
    base-uri 'self';
    form-action 'self';
    frame-ancestors 'none';
    ${secure ? "upgrade-insecure-requests;" : ""}
  `
    .replace(/\s{2,}/g, " ")
    .trim();
}

// style-src keeps 'unsafe-inline': this app sets a handful of dynamic inline
// `style` attributes (accent-color swatches, progress bars) rather than
// `<style>` tags — CSP nonces only cover the latter, so there's no nonce
// equivalent for inline style *attributes* without much heavier machinery.
// img-src allows any https:/data: source since ogImageUrl/faviconUrl are
// admin-configured external URLs (Setting row), not public user input.

// Next.js 16 renamed `middleware.ts`/`export function middleware` to
// `proxy.ts`/`export function proxy`. Same host-based routing behavior the
// SDD describes for `middleware.ts`.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  const nextInit = { request: { headers: requestHeaders } };

  // Over plain HTTP (a home network, a first look at port 3000) the browser must
  // not be told to fetch everything over HTTPS: no script would ever load.
  const secure = siteFromHeaders(request.headers).protocol === "https";
  const withCsp = (response: NextResponse) => {
    response.headers.set("Content-Security-Policy", buildCsp(nonce, secure));
    return response;
  };

  const settings = await getSettings();
  const role = siteRoleForHost(request.headers.get("host") ?? "", settings);
  const show = (path: string) => {
    const url = path === pathname ? undefined : new URL(path, request.url);
    const response = url ? NextResponse.rewrite(url, nextInit) : NextResponse.next(nextInit);
    return withCsp(response);
  };

  if (role === "display") {
    // The redirect is left to a page: Next shortens the Location header of a
    // redirect from the proxy to a path if both hosts share a parent domain
    // (vercel/next.js#75173), and the visitor would stay on the display domain.
    const url = new URL("/display-redirect", request.url);
    url.searchParams.set("path", pathname);
    return withCsp(NextResponse.rewrite(url, nextInit));
  }

  if (pathname === "/robots.txt") return show(pathname);

  // An article site is a blog of its own: the list at "/", every post right
  // below it. Nothing else of this app exists there.
  if (role === "article1" || role === "article2") {
    if (pathname === "/") return show("/article");
    if (/^\/article\/[a-z0-9-]+$/.test(pathname)) return show(pathname);
    if (/^\/[a-z0-9-]+$/.test(pathname)) return show(`/article${pathname}`);
    return show("/route-not-available");
  }
  if (pathname === "/article" || pathname.startsWith("/article/")) {
    return show("/route-not-available");
  }

  // An unknown host is treated like MAIN. It can only be one that the reverse
  // proxy was told to forward, or the bare address during the first setup.
  return show(pathname);
}

export const config = {
  // API routes work the same on every domain and need no page policy. For uploads
  // it is essential that they stay out: Next.js keeps a copy of every request body
  // that passes through the proxy, and cuts it off after 10 MB.
  matcher: ["/((?!api/|_next/static|_next/image|favicon.ico|icon.svg).*)"],
};
