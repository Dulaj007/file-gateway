import type { Metadata } from "next";
import { SettingsForm } from "@/components/settings-form";
import { requireAdminPage } from "@/lib/auth";
import { serializeSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage({ params }: PageProps<"/[secret]/dashboard/settings">) {
  const { settings } = await requireAdminPage((await params).secret);
  return (
    <>
      <h1 className="page-title">Settings</h1>
      <SettingsForm settings={serializeSettings(settings)} />
    </>
  );
}
