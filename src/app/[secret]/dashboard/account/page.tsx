import type { Metadata } from "next";
import { PasswordForm } from "@/components/password-form";
import { requireAdminPage } from "@/lib/auth";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage({ params }: PageProps<"/[secret]/dashboard/account">) {
  const { admin } = await requireAdminPage((await params).secret);
  return (
    <>
      <h1 className="page-title">Account</h1>
      <p className="mb-5 text-muted">
        Signed in as <strong className="text-fg">{admin.username}</strong>.
      </p>
      <PasswordForm username={admin.username} />
    </>
  );
}
