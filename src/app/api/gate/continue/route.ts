import { NextResponse } from "next/server";
import { z } from "zod";
import { advanceSession } from "@/lib/flow";
import { articleDomains, flowRoute, refuse } from "@/lib/flow-route";
import { siteFromHeaders } from "@/lib/url";

export const { OPTIONS, POST } = flowRoute({
  body: z.object({ token: z.string().min(1).max(1000) }),
  pointsPerMinute: 30,
  domains: articleDomains,
  async handle({ token }, { request }) {
    const result = await advanceSession(siteFromHeaders(request.headers), token);
    return result.ok ? NextResponse.json({ nextUrl: result.nextUrl }) : refuse(result);
  },
});
