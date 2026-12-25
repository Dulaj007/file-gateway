import Link from "next/link";
import { GatewayCard } from "@/components/gateway-card";

export default function NotFound() {
  return (
    <GatewayCard>
      <h1 className="text-2xl font-extrabold">This page does not exist</h1>
      <p className="text-muted">Check the address, or go on from the start page.</p>
      <Link href="/" className="btn btn-line">
        Go to the start page
      </Link>
    </GatewayCard>
  );
}
