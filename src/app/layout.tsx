import type { CSSProperties } from "react";
import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Archivo } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { inkOn, parseHex, readableOn } from "@/lib/color";
import { getSettings } from "@/lib/settings";
import "./globals.css";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
});

const FALLBACK_ACCENT = "#ffc42e";

// Name, colours and limits come from the settings, which can change at any time.
// Without this, pages that look static would keep the values from the last build.
export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eceeea" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1412" },
  ],
};

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  const title = settings.metaTitle || settings.siteName;
  const description =
    settings.metaDescription ||
    settings.siteTagline ||
    "Upload a picture, a video or a zip archive and get a link to share.";
  const images = settings.ogImageUrl ? [settings.ogImageUrl] : undefined;

  return {
    title: { default: title, template: `%s · ${settings.siteName}` },
    description,
    openGraph: { title, description, siteName: settings.siteName, images },
    twitter: { card: images ? "summary_large_image" : "summary", title, description, images },
    icons: { icon: settings.faviconUrl || "/icon.svg" },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const settings = await getSettings();
  const accent = parseHex(settings.accentColor) ? settings.accentColor : FALLBACK_ACCENT;
  const colors = {
    "--accent": accent,
    "--accent-ink": inkOn(accent),
    "--accent-text-light": readableOn(accent, "#eceeea"),
    "--accent-text-dark": readableOn(accent, "#0f1412"),
  } as CSSProperties;
  // proxy.ts allows inline scripts only with this value, and next-themes needs one
  // to set the theme before the first paint.
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${archivo.variable} h-full antialiased`}
      style={colors}
    >
      <body className="flex min-h-full flex-col">
        <ThemeProvider
          attribute="class"
          defaultTheme={settings.themeDefault}
          enableSystem
          nonce={nonce}
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
