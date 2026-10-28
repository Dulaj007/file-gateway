import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";

export async function POST(request: Request, context: RouteContext<"/[secret]/api/logout">) {
  const { secret } = await context.params;
  const guard = await requireAdminApi(secret, request, true);
  if (!guard.ok) return guard.response;
  guard.session.destroy();
  return NextResponse.json({ ok: true });
}
