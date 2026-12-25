import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DayChart } from "@/components/day-chart";
import { requireAdminPage } from "@/lib/auth";
import { formatBytes } from "@/lib/format";
import { getSetupNotes, getStats } from "@/lib/stats";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage({ params }: PageProps<"/[secret]/dashboard/overview">) {
  const { secret } = await params;
  const { settings } = await requireAdminPage(secret);
  const [stats, notes] = await Promise.all([getStats(settings), getSetupNotes(settings)]);
  const base = `/${secret}/dashboard`;
  const used = stats.capBytes > 0 ? Math.min(1, stats.usedBytes / stats.capBytes) : 0;

  return (
    <>
      <h1 className="page-title">Overview</h1>
      <div className="flex flex-col gap-5">
        {notes.length > 0 && (
          <section className="ticket-part p-5 sm:px-6" aria-labelledby="notes">
            <h2 id="notes" className="font-bold">
              {notes.length === 1 ? "One thing is not set up" : "Some things are not set up"}
            </h2>
            <ul className="mt-2 flex flex-col gap-1">
              {notes.map((note) => (
                <li key={note.text}>
                  <Link
                    href={`${base}/${note.page}`}
                    className="inline-flex items-baseline gap-2 underline underline-offset-4"
                  >
                    {note.text}
                    <ArrowRight size={14} aria-hidden="true" className="shrink-0 self-center" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="grid gap-5 lg:grid-cols-2">
          <DayChart title="Uploads" unit="files" days={stats.uploads} />
          <DayChart title="Downloads" unit="downloads" days={stats.downloads} />
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <section className="panel p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-muted">Space</h2>
            <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
              <span className="narrow text-4xl font-extrabold tabular-nums">
                {formatBytes(stats.usedBytes)}
              </span>
              <span className="text-sm text-muted">of {formatBytes(stats.capBytes)}</span>
            </p>
            <div
              role="meter"
              aria-label="Space in use"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(used * 100)}
              className="mt-5 h-2.5 overflow-hidden rounded-full bg-well"
            >
              <div
                className="h-full min-w-1 rounded-full bg-accent-text"
                style={{ width: `${used * 100}%` }}
              />
            </div>
            <dl className="mt-5 grid grid-cols-[1fr_auto] gap-y-1.5 text-[0.9375rem]">
              <dt className="text-muted">Files that can be downloaded</dt>
              <dd className="text-right font-semibold tabular-nums">{stats.files.active}</dd>
              <dt className="text-muted">Switched off or expired</dt>
              <dd className="text-right font-semibold tabular-nums">
                {stats.files.total - stats.files.active}
              </dd>
              {stats.diskFreeBytes !== null && (
                <>
                  <dt className="text-muted">Free on the disk</dt>
                  <dd className="text-right font-semibold tabular-nums">
                    {formatBytes(stats.diskFreeBytes)}
                  </dd>
                </>
              )}
            </dl>
          </section>

          <section className="panel p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-muted">Downloaded most</h2>
            {stats.popular.length === 0 ? (
              <p className="mt-4 text-[0.9375rem] text-muted">
                Nothing has been downloaded yet. Upload a file and share its link.
              </p>
            ) : (
              <ol className="mt-3 divide-y divide-border">
                {stats.popular.map((file) => (
                  <li key={file.id} className="flex items-baseline justify-between gap-4 py-2.5">
                    <Link
                      href={`${base}/files?query=${file.publicSlug}`}
                      className="truncate underline-offset-4 hover:underline"
                    >
                      {file.originalName}
                    </Link>
                    <span className="font-semibold tabular-nums">{file.downloadCount}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
