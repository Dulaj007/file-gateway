import { requireAdminPage } from "@/lib/auth";
import { CsrfProvider } from "@/components/csrf-provider";
import { DashboardSidebar } from "@/components/dashboard-sidebar";

export default async function DashboardLayout({
  children,
  params,
}: LayoutProps<"/[secret]/dashboard">) {
  const { secret } = await params;
  const { settings, csrfToken } = await requireAdminPage(secret);

  return (
    <CsrfProvider token={csrfToken}>
      <div className="flex min-h-full flex-1">
        <DashboardSidebar secret={secret} siteName={settings.siteName} />
        <main className="flex-1 overflow-x-auto p-8">{children}</main>
      </div>
    </CsrfProvider>
  );
}
