import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { FlowAction } from "@/components/flow-action";
import { GatewayCard } from "@/components/gateway-card";
import { openTicket } from "@/lib/flow";
import { getSettings } from "@/lib/settings";
import { siteFromHeaders } from "@/lib/url";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function StartPage({ params }: PageProps<"/d/[slug]">) {
  const { slug } = await params;
  const settings = await getSettings();
  const site = siteFromHeaders(await headers());

  // With a gateway domain set, the visible flow happens there and MAIN only
  // passes visitors on. That domain may also point at this app: then this is
  // already the right place, and another redirect would never end.
  if (settings.middleDomain && settings.middleDomain !== site.host) {
    redirect(`${site.protocol}://${settings.middleDomain}/d/${encodeURIComponent(slug)}`);
  }

  const opened = await openTicket(slug);
  if (!opened) {
    return (
      <GatewayCard>
        <p className="text-fg">This link is invalid or has expired.</p>
      </GatewayCard>
    );
  }

  return (
    <GatewayCard>
      <p className="text-sm text-muted">You&apos;re about to download</p>
      <h1 className="break-all text-lg font-semibold text-fg">{opened.file.originalName}</h1>
      <FlowAction
        seconds={opened.seconds}
        label="Continue"
        endpoint="/api/flow/start"
        body={{ publicSlug: slug, ticket: opened.ticket }}
        redirectKey="nextUrl"
      />
    </GatewayCard>
  );
}
