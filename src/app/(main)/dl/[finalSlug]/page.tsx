import type { Metadata } from "next";
import { DeadLink } from "@/components/dead-link";
import { FlowAction } from "@/components/flow-action";
import { FlowTicket } from "@/components/flow-ticket";
import { ReportLink } from "@/components/report-link";
import { peekSession, remainingSeconds, stopsOf, ticketCode } from "@/lib/flow";
import { formatDate } from "@/lib/format";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Download", robots: { index: false, follow: false } };

export default async function FinalPage({ params, searchParams }: PageProps<"/dl/[finalSlug]">) {
  const { finalSlug } = await params;
  const { g: token } = await searchParams;
  const peek = typeof token === "string" ? await peekSession(token) : { ok: false as const };

  // A token of an earlier step, or for another file, is no key to this page.
  if (!peek.ok || peek.stop !== "final" || peek.file.finalSlug !== finalSlug) {
    return <DeadLink restartSlug={peek.ok ? peek.file.publicSlug : peek.publicSlug} />;
  }

  const { file, session } = peek;
  const seconds = (await getSettings()).timerFinalSeconds;
  return (
    <div className="flex flex-1 flex-col items-center px-5 pt-8 pb-16 sm:pt-16">
      <FlowTicket
        code={ticketCode(file)}
        fileName={file.originalName}
        sizeBytes={Number(file.sizeBytes)}
        category={file.category}
        step={session.currentStep}
        steps={stopsOf(session).length + 1}
      >
        <FlowAction
          seconds={remainingSeconds(session.stepStartedAt.getTime(), seconds)}
          totalSeconds={seconds}
          label="Download"
          endpoint="/api/flow/complete"
          body={{ token: token as string }}
          redirectKey="downloadUrl"
        />
      </FlowTicket>
      <div className="mt-8 w-full max-w-md text-sm text-muted">
        {file.expiresAt && <p>Kept until {formatDate(file.expiresAt)}.</p>}
        {file.sha256 && (
          <details className="mt-2">
            <summary className="w-fit cursor-pointer py-1 hover:text-fg">
              Check that the file arrived complete
            </summary>
            <p className="mt-2 leading-relaxed">
              The SHA-256 checksum of the download has to be the same as this one:
            </p>
            <code className="panel mt-2 block p-3 font-sans wrap-anywhere text-fg">
              {file.sha256}
            </code>
          </details>
        )}
        <ReportLink slug={file.publicSlug} />
      </div>
    </div>
  );
}
