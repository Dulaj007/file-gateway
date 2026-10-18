import { NextResponse } from "next/server";
import { z } from "zod";
import { completeSession } from "@/lib/flow";
import { flowRoute, gatewayDomains, refuse } from "@/lib/flow-route";
import { siteFromHeaders } from "@/lib/url";

export const { OPTIONS, POST } = flowRoute({
  body: z.object({ token: z.string().min(1).max(1000) }),
  pointsPerMinute: 30,
  domains: gatewayDomains,
  async handle({ token }, { request }) {
    const result = await completeSession(siteFromHeaders(request.headers), token);
    return result.ok ? NextResponse.json({ downloadUrl: result.downloadUrl }) : refuse(result);
  },
});
