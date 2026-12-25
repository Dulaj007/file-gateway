import type { Metadata } from "next";
import { AdminProvider } from "@/components/admin-context";
import { AdminNav } from "@/components/admin-nav";
import { requireAdminPage } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s · Dashboard" },
};

export default async function DashboardLayout({
  children,
  params,
}: LayoutProps<"/[secret]/dashboard">) {
  const { secret } = await params;
  const { settings, csrfToken } = await requireAdminPage(secret);
  const openReports = await db.report.count({ where: { resolvedAt: null } });

  return (
    <AdminProvider secret={secret} csrfToken={csrfToken}>
      <div className="flex flex-1 flex-col lg:flex-row">
        <AdminNav siteName={settings.siteName} openReports={openReports} />
        <main className="min-w-0 flex-1 px-4 py-7 sm:px-8 lg:py-9">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </AdminProvider>
  );
}
