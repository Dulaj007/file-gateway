import { redirect } from "next/navigation";
import { getSignedIn } from "@/lib/auth";
import { GatewayCard } from "@/components/gateway-card";
import { LoginForm } from "@/components/login-form";

export default async function LoginPage({ params }: PageProps<"/[secret]/login">) {
  const { secret } = await params;

  if (await getSignedIn()) {
    redirect(`/${secret}/dashboard`);
  }

  return (
    <GatewayCard>
      <h1 className="text-lg font-semibold text-fg">Sign in</h1>
      <LoginForm secret={secret} />
    </GatewayCard>
  );
}
