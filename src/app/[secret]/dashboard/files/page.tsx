import type { Metadata } from "next";
import { FilesManager } from "@/components/files-manager";
import { requireAdminPage } from "@/lib/auth";

export const metadata: Metadata = { title: "Files" };

export default async function FilesPage({
  params,
  searchParams,
}: PageProps<"/[secret]/dashboard/files">) {
  await requireAdminPage((await params).secret);
  const { query } = await searchParams;
  return (
    <>
      <h1 className="page-title">Files</h1>
      <FilesManager initialQuery={typeof query === "string" ? query : ""} />
    </>
  );
}
