import type { Metadata } from "next";
import Link from "next/link";
import { ReportActions } from "@/components/report-actions";
import { cn } from "@/lib/cn";
import { requireAdminPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { REPORT_REASONS, type ReportReason } from "@/lib/report-reasons";

export const metadata: Metadata = { title: "Reports" };

const LIMIT = 100;

export default async function ReportsPage({
  params,
  searchParams,
}: PageProps<"/[secret]/dashboard/reports">) {
  const { secret } = await params;
  await requireAdminPage(secret);
  const done = (await searchParams).show === "done";

  const reports = await db.report.findMany({
    where: done ? { NOT: { resolvedAt: null } } : { resolvedAt: null },
    orderBy: done ? { resolvedAt: "desc" } : { createdAt: "asc" },
    take: LIMIT,
  });
  const files = new Map(
    (
      await db.fileItem.findMany({
        where: { id: { in: reports.map((report) => report.fileId) } },
        select: { id: true, downloadEnabled: true },
      })
    ).map((file) => [file.id, file])
  );
  const base = `/${secret}/dashboard`;

  return (
    <>
      <h1 className="page-title">Reports</h1>
      <nav aria-label="Which reports" className="-mx-1 mb-4 flex">
        {[
          { label: "Open", href: `${base}/reports`, active: !done },
          { label: "Dealt with", href: `${base}/reports?show=done`, active: done },
        ].map((tab) => (
          <Link
            key={tab.label}
            href={tab.href}
            aria-current={tab.active ? "page" : undefined}
            className={cn(
              "rounded px-2.5 py-1.5 text-sm",
              tab.active ? "bg-fg font-semibold text-bg" : "text-muted hover:text-fg"
            )}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      {reports.length === 0 ? (
        <p className="panel p-6 text-muted">
          {done ? "No report has been dealt with yet." : "Nobody has reported a file."}
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {reports.map((report) => {
            const file = files.get(report.fileId);
            const state = !file ? "deleted" : file.downloadEnabled ? "on" : "off";
            return (
              <li key={report.id} className="panel p-5 sm:p-6">
                <h2 className="font-bold wrap-anywhere">
                  {file ? (
                    <Link
                      href={`${base}/files?query=${report.publicSlug}`}
                      className="underline-offset-4 hover:underline"
                    >
                      {report.fileName}
                    </Link>
                  ) : (
                    report.fileName
                  )}
                </h2>
                <p className="mt-1 text-sm text-muted">
                  {REPORT_REASONS[report.reason as ReportReason] ?? report.reason}, reported{" "}
                  {formatDateTime(report.createdAt)}
                  {report.ip && ` from ${report.ip}`}.{" "}
                  {state === "deleted" && "The file has been deleted."}
                  {state === "off" && "The file is switched off."}
                </p>
                <p className="mt-3 max-w-[75ch] whitespace-pre-line wrap-anywhere">
                  {report.details}
                </p>
                {report.contact && (
                  <p className="mt-3 text-sm">
                    <a href={`mailto:${report.contact}`} className="underline underline-offset-4">
                      {report.contact}
                    </a>
                  </p>
                )}
                <ReportActions
                  id={report.id}
                  fileName={report.fileName}
                  state={state}
                  done={done}
                />
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
