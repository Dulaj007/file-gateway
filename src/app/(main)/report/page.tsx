import type { Metadata } from "next";
import Link from "next/link";
import { ReportForm } from "@/components/report-form";

export const metadata: Metadata = {
  title: "Report a file",
  robots: { index: false, follow: true },
};

export default async function ReportPage({ searchParams }: PageProps<"/report">) {
  const { file } = await searchParams;
  return (
    <div className="mx-auto w-full max-w-6xl px-5 pt-8 pb-20 sm:px-8 sm:pt-14">
      <h1 className="wide text-4xl leading-tight font-extrabold">Report a file</h1>
      <p className="mt-4 mb-8 max-w-[60ch] leading-relaxed text-muted">
        The operator of this site looks at every report and can switch a file off right away. For a
        formal copyright notice, see what it{" "}
        <Link href="/dmca" className="text-fg underline underline-offset-4">
          has to contain
        </Link>
        .
      </p>
      <ReportForm file={typeof file === "string" ? file : ""} />
    </div>
  );
}
