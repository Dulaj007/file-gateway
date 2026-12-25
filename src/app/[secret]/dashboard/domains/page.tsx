import type { Metadata } from "next";
import { DomainsForm } from "@/components/domains-form";
import { requireAdminPage } from "@/lib/auth";
import { serializeSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Domains" };

export default async function DomainsPage({ params }: PageProps<"/[secret]/dashboard/domains">) {
  const { settings } = await requireAdminPage((await params).secret);
  return (
    <>
      <h1 className="page-title">Domains</h1>
      <DomainsForm settings={serializeSettings(settings)} />
    </>
  );
}
