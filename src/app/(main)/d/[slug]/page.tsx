import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DeadLink } from "@/components/dead-link";
import { FlowAction } from "@/components/flow-action";
import { FlowTicket } from "@/components/flow-ticket";
import { ReportLink } from "@/components/report-link";
import { findDownloadableFile, openTicket, ticketCode } from "@/lib/flow";
import { formatBytes, formatDate } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { siteFromHeaders } from "@/lib/url";

// What a chat shows when the link is pasted. Search engines should not list it.
export async function generateMetadata({ params }: PageProps<"/d/[slug]">): Promise<Metadata> {
  const file = await findDownloadableFile({ publicSlug: (await params).slug });
  const robots = { index: false, follow: false };
  if (!file) return { title: "Link not found", robots };
  const description = `${formatBytes(Number(file.sizeBytes))}, ready to download.`;
  return {
    title: file.originalName,
    description,
    robots,
    openGraph: { title: file.originalName, description },
  };
}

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
  if (!opened) return <DeadLink />;

  const { file, steps, seconds, ticket } = opened;
  return (
    <div className="flex flex-1 flex-col items-center px-5 pt-8 pb-16 sm:pt-16">
      <FlowTicket
        code={ticketCode(file)}
        fileName={file.originalName}
        sizeBytes={Number(file.sizeBytes)}
        category={file.category}
        step={1}
        steps={steps}
      >
        <FlowAction
          seconds={seconds}
          label="Continue"
          endpoint="/api/flow/start"
          body={{ publicSlug: slug, ticket }}
          redirectKey="nextUrl"
        />
      </FlowTicket>
      <p className="mt-8 max-w-md text-center text-sm leading-relaxed text-balance text-muted">
        {steps > 2
          ? `The way to the file leads over ${steps === 3 ? "one article" : "two articles"}.`
          : "The file is on the next page."}
        {file.expiresAt && ` The file is kept until ${formatDate(file.expiresAt)}.`}
      </p>
      <ReportLink slug={slug} />
    </div>
  );
}
