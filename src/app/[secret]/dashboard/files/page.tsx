import { FilesTable } from "@/components/files-table";
import { requireAdminPage } from "@/lib/auth";

export default async function FilesPage({ params }: PageProps<"/[secret]/dashboard/files">) {
  const { secret } = await params;
  await requireAdminPage(secret);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold text-fg">Files</h1>
      <FilesTable secret={secret} />
    </div>
  );
}
