import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettings, serializeSettings } from "@/lib/settings";
import { domainErrors, fieldErrors, settingsSchema, type FieldErrors } from "@/lib/settings-schema";
import { siteFromHeaders } from "@/lib/url";

type Context = RouteContext<"/[secret]/api/settings">;

export async function GET(_request: Request, context: Context) {
  const { secret } = await context.params;
  const guard = await requireAdminApi(secret);
  if (!guard.ok) return guard.response;
  return NextResponse.json({ settings: serializeSettings(await getSettings()) });
}

function invalid(fields: FieldErrors) {
  const error = Object.values(fields)[0] ?? "Invalid settings.";
  return NextResponse.json({ error, fields }, { status: 400 });
}

// Takes any part of the settings, each form of the dashboard sends its own.
export async function PUT(request: Request, context: Context) {
  const { secret } = await context.params;
  const guard = await requireAdminApi(secret, request, true);
  if (!guard.ok) return guard.response;

  const parsed = settingsSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalid(fieldErrors(parsed.error));

  const current = await getSettings();
  const errors = domainErrors(current, parsed.data, siteFromHeaders(request.headers).host);
  if (Object.keys(errors).length > 0) return invalid(errors);

  const updated = await db.setting.update({ where: { id: 1 }, data: parsed.data });
  return NextResponse.json({ settings: serializeSettings(updated) });
}
