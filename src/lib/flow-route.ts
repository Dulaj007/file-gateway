import { NextResponse } from "next/server";
import type { z } from "zod";
import { corsPreflight, matchOrigin, withCors } from "@/lib/cors";
import type { Refusal } from "@/lib/flow";
import { getClientIp } from "@/lib/ipusage";
import { checkRateLimit, createRateLimiter } from "@/lib/ratelimit";
import { readJson } from "@/lib/read-json";
import { getSettings } from "@/lib/settings";
import type { Setting } from "@/generated/prisma/client";

type Caller = {
  request: Request;
  settings: Setting;
  ip: string;
  /** Set if the call comes from another site that is allowed to make it. */
  origin: string | null;
};

export const gatewayDomains = (settings: Setting) => [settings.middleDomain || settings.mainDomain];
export const articleDomains = (settings: Setting) => [
  settings.article1Domain,
  settings.article2Domain,
];

export function refuse({ status, reason, waitSeconds, restartUrl }: Refusal): NextResponse {
  return NextResponse.json({ error: reason, waitSeconds, restartUrl }, { status });
}

// The steps of the flow are called by pages of this app and by article or
// gateway sites that run elsewhere. They share the same frame: CORS for exactly
// the configured domains, a request limit per address, and a checked body.
export function flowRoute<Body>(options: {
  body: z.ZodType<Body>;
  pointsPerMinute: number;
  domains: (settings: Setting) => string[];
  handle: (body: Body, caller: Caller) => Promise<NextResponse>;
}) {
  const limiter = createRateLimiter({
    points: options.pointsPerMinute,
    duration: 60,
    blockDuration: 60,
  });

  async function OPTIONS(request: Request) {
    return corsPreflight(matchOrigin(request, options.domains(await getSettings())));
  }

  async function POST(request: Request) {
    const settings = await getSettings();
    const origin = matchOrigin(request, options.domains(settings));
    const ip = getClientIp(request);

    if (!(await checkRateLimit(limiter, ip))) {
      return withCors(
        NextResponse.json({ error: "Too many requests. Try again in a minute." }, { status: 429 }),
        origin
      );
    }
    const parsed = options.body.safeParse(await readJson(request));
    if (!parsed.success) {
      return withCors(NextResponse.json({ error: "Invalid request." }, { status: 400 }), origin);
    }
    return withCors(await options.handle(parsed.data, { request, settings, ip, origin }), origin);
  }

  return { OPTIONS, POST };
}
