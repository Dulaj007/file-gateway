import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { fileQuerySchema, listFiles } from "@/lib/files";
import { getSettings } from "@/lib/settings";
import { siteFromHeaders } from "@/lib/url";

export async function GET(request: Request, context: RouteContext<"/[secret]/api/files">) {
  const { secret } = await context.params;
  const guard = await requireAdminApi(secret);
  if (!guard.ok) return guard.response;

  const parsed = fileQuerySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) return NextResponse.json({ error: "Invalid query." }, { status: 400 });
  return NextResponse.json(
    await listFiles(parsed.data, await getSettings(), siteFromHeaders(request.headers))
  );
}
