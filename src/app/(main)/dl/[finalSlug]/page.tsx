import type { Metadata } from "next";
import Link from "next/link";
import { FlowAction } from "@/components/flow-action";
import { GatewayCard } from "@/components/gateway-card";
import { peekSession, remainingSeconds } from "@/lib/flow";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function FinalPage({ params, searchParams }: PageProps<"/dl/[finalSlug]">) {
  const { finalSlug } = await params;
  const { g: token } = await searchParams;
  const peek = typeof token === "string" ? await peekSession(token) : { ok: false as const };

  // A token of an earlier step, or for another file, is no key to this page.
  if (!peek.ok || peek.stop !== "final" || peek.file.finalSlug !== finalSlug) {
    const publicSlug = peek.ok ? peek.file.publicSlug : peek.publicSlug;
    return (
      <GatewayCard>
        <p className="text-fg">This page has already been used or has expired.</p>
        {publicSlug && (
          <Link href={`/d/${publicSlug}`} className="text-sm font-medium text-accent">
            Start again
          </Link>
        )}
      </GatewayCard>
    );
  }

  const settings = await getSettings();
  const seconds = settings.timerFinalSeconds;
  return (
    <GatewayCard>
      <p className="text-sm text-muted">Your file is ready</p>
      <h1 className="break-all text-lg font-semibold text-fg">{peek.file.originalName}</h1>
      <FlowAction
        seconds={remainingSeconds(peek.session.stepStartedAt.getTime(), seconds)}
        totalSeconds={seconds}
        label="Download"
        endpoint="/api/flow/complete"
        body={{ token: token as string }}
        redirectKey="downloadUrl"
      />
    </GatewayCard>
  );
}
