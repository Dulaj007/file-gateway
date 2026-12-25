import Link from "next/link";
import { GatewayCard } from "@/components/gateway-card";

export function DeadLink({ restartSlug }: { restartSlug?: string }) {
  if (restartSlug) {
    return (
      <GatewayCard>
        <h1 className="text-2xl font-extrabold">This ticket has been used</h1>
        <p className="text-muted">
          Each page of the way works once and for a limited time. The file is still here: start
          again to get a new ticket.
        </p>
        <Link href={`/d/${restartSlug}`} className="btn btn-ink">
          Start again
        </Link>
      </GatewayCard>
    );
  }
  return (
    <GatewayCard>
      <h1 className="text-2xl font-extrabold">Nothing here under this link</h1>
      <p className="text-muted">
        The file has expired, was deleted, or the link was not copied completely. Ask the person who
        sent it to you for a new one.
      </p>
      <Link href="/" className="btn btn-line">
        Go to the start page
      </Link>
    </GatewayCard>
  );
}
