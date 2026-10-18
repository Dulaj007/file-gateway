import { NextResponse } from "next/server";
import { z } from "zod";
import { startSession } from "@/lib/flow";
import { flowRoute, gatewayDomains, refuse } from "@/lib/flow-route";
import { siteFromHeaders } from "@/lib/url";

export const { OPTIONS, POST } = flowRoute({
  body: z.object({
    publicSlug: z.string().min(1).max(100),
    ticket: z.string().max(1000).optional(),
  }),
  pointsPerMinute: 20,
  domains: gatewayDomains,
  async handle(body, { request, settings, ip, origin }) {
    const site = siteFromHeaders(request.headers);
    // A gateway site that runs elsewhere may predate tickets. Its first timer is
    // then only as strict as that site is; every later one is checked here.
    const ticketOptional = Boolean(
      settings.middleDomain && origin && settings.middleDomain !== site.host
    );
    const result = await startSession(site, { ...body, ticketOptional }, ip);
    return result.ok ? NextResponse.json({ nextUrl: result.nextUrl }) : refuse(result);
  },
});
