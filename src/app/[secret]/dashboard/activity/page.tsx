import type { Metadata } from "next";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { requireAdminPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Activity" };

const PAGE_SIZE = 50;
const ACTIONS: Record<string, string> = {
  upload: "Upload",
  download: "Download",
  delete: "Deleted",
  report: "Report",
  admin_login: "Sign-in",
  login_failed: "Failed sign-in",
  password_changed: "New password",
};

export default async function ActivityPage({
  params,
  searchParams,
}: PageProps<"/[secret]/dashboard/activity">) {
  const { secret } = await params;
  const { settings } = await requireAdminPage(secret);
  const query = await searchParams;
  const action = typeof query.action === "string" && ACTIONS[query.action] ? query.action : "";
  const page = Math.max(1, Math.trunc(Number(query.page)) || 1);

  const entries = await db.auditLog.findMany({
    where: action ? { action } : {},
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE + 1, // one more tells whether there is another page
  });
  const base = `/${secret}/dashboard/activity`;
  const pageLink = (number: number) =>
    `${base}?${new URLSearchParams({ ...(action && { action }), page: String(number) })}`;

  return (
    <>
      <h1 className="page-title">Activity</h1>
      <nav aria-label="Kind of entry" className="-mx-1 mb-4 flex flex-wrap">
        {[["", "Everything"], ...Object.entries(ACTIONS)].map(([value, label]) => (
          <Link
            key={value}
            href={value ? `${base}?action=${value}` : base}
            aria-current={value === action ? "page" : undefined}
            className={cn(
              "rounded px-2.5 py-1.5 text-sm",
              value === action ? "bg-fg font-semibold text-bg" : "text-muted hover:text-fg"
            )}
          >
            {label}
          </Link>
        ))}
      </nav>
      {entries.length === 0 ? (
        <p className="panel p-6 text-muted">Nothing has happened here yet.</p>
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full text-left text-[0.9375rem]">
            <thead className="text-sm text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">When</th>
                <th className="px-4 py-3 font-medium">What</th>
                <th className="px-4 py-3 font-medium">About</th>
                <th className="px-4 py-3 font-medium max-sm:hidden">Address</th>
              </tr>
            </thead>
            <tbody>
              {entries.slice(0, PAGE_SIZE).map((entry) => (
                <tr key={entry.id} className="border-t border-border">
                  <td className="px-4 py-2.5 whitespace-nowrap text-muted tabular-nums">
                    {formatDateTime(entry.createdAt)}
                  </td>
                  <td
                    className={cn(
                      "px-4 py-2.5 whitespace-nowrap",
                      entry.action === "login_failed" && "text-danger"
                    )}
                  >
                    {ACTIONS[entry.action] ?? entry.action}
                  </td>
                  <td className="min-w-32 px-4 py-2.5 wrap-anywhere">{entry.detail}</td>
                  <td className="px-4 py-2.5 whitespace-nowrap text-muted max-sm:hidden">
                    {entry.ip}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="mt-4 flex items-center justify-between gap-4 text-sm text-muted">
        <span>Entries are erased after {settings.logRetentionDays} days.</span>
        <span className="flex gap-2">
          {page > 1 && (
            <Link className="btn btn-line btn-small" href={pageLink(page - 1)}>
              Newer
            </Link>
          )}
          {entries.length > PAGE_SIZE && (
            <Link className="btn btn-line btn-small" href={pageLink(page + 1)}>
              Older
            </Link>
          )}
        </span>
      </div>
    </>
  );
}
