import { PasswordForm } from "@/components/password-form";
import { requireAdminPage } from "@/lib/auth";

export default async function AccountPage({ params }: PageProps<"/[secret]/dashboard/account">) {
  const { secret } = await params;
  const { admin } = await requireAdminPage(secret);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold text-fg">Account</h1>
      <PasswordForm secret={secret} username={admin.username} />
    </div>
  );
}
