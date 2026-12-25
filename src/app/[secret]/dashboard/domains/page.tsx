import { DomainsForm } from "@/components/domains-form";
import { requireAdminPage } from "@/lib/auth";

export default async function DomainsPage({ params }: PageProps<"/[secret]/dashboard/domains">) {
  const { secret } = await params;
  await requireAdminPage(secret);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold text-fg">Domains</h1>
      <DomainsForm secret={secret} />
    </div>
  );
}
