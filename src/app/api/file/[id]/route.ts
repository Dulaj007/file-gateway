import { NextResponse } from "next/server";
import { logAudit } from "@/lib/audit";
import { redeemDownloadToken } from "@/lib/flow";
import { streamFileResponse } from "@/lib/file-stream";
import { getClientIp } from "@/lib/ipusage";
import { getSettings } from "@/lib/settings";

type Context = RouteContext<"/api/file/[id]">;

export async function GET(request: Request, context: Context) {
  const { id } = await context.params;
  const token = new URL(request.url).searchParams.get("dl");
  if (!token) return NextResponse.json({ error: "Missing download token." }, { status: 400 });

  const ip = getClientIp(request);
  const result = await redeemDownloadToken(id, token, ip);
  if (!result.ok) return NextResponse.json({ error: result.reason }, { status: result.status });

  // Resuming or fetching the file in pieces is still one download.
  if (result.first) await logAudit("download", result.file.originalName, ip);

  const settings = await getSettings();
  return streamFileResponse(request, result.file, {
    transferKey: result.sessionId,
    limitKBps: settings.bandwidthLimitKBps,
  });
}

// Without this, Next.js answers HEAD by running GET: a link preview or a
// download manager that only asks for the size would use up the token.
export function HEAD() {
  return new NextResponse(null, { status: 405, headers: { Allow: "GET" } });
}
