import { NextResponse } from "next/server";
import { z } from "zod";
import { openTicket } from "@/lib/flow";
import { flowRoute, gatewayDomains } from "@/lib/flow-route";

// For a gateway site that runs elsewhere. It asks for a ticket when its start
// page opens and sends it back with flow/start. The start page of this app gets
// its ticket while it is rendered.
export const { OPTIONS, POST } = flowRoute({
  body: z.object({ publicSlug: z.string().min(1).max(100) }),
  pointsPerMinute: 30,
  domains: gatewayDomains,
  async handle({ publicSlug }) {
    const opened = await openTicket(publicSlug);
    if (!opened) {
      return NextResponse.json({ error: "This link is invalid or has expired." }, { status: 404 });
    }
    const { ticket, seconds, file } = opened;
    return NextResponse.json({
      ticket,
      timerSeconds: seconds,
      file: { name: file.originalName, sizeBytes: Number(file.sizeBytes), category: file.category },
    });
  },
});
