import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { robots: { index: false, follow: false } };

// Anything but the path from the settings does not exist. The pages of the
// dashboard check this again together with the session: see requireAdminPage.
export default async function SecretLayout({ children, params }: LayoutProps<"/[secret]">) {
  const { secret } = await params;
  const settings = await getSettings();

  if (secret !== settings.adminSecretPath) {
    notFound();
  }

  return children;
}
