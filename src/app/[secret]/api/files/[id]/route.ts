import { NextResponse } from "next/server";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth";
import { db } from "@/lib/db";
import { deleteFile } from "@/lib/delete-file";
import { serializeFile } from "@/lib/files";
import { getClientIp } from "@/lib/ipusage";
import { resolveReports } from "@/lib/reports";

const bodySchema = z.object({
  downloadEnabled: z.boolean().optional(),
  // Null keeps the file until someone deletes it.
  expiresAt: z.iso
    .datetime()
    .refine((date) => new Date(date) > new Date(), "Pick a day in the future.")
    .nullable()
    .optional(),
});

export async function PATCH(request: Request, context: RouteContext<"/[secret]/api/files/[id]">) {
  const { secret, id } = await context.params;
  const guard = await requireAdminApi(secret, request, true);
  if (!guard.ok) return guard.response;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const file = await db.fileItem.update({ where: { id }, data: parsed.data }).catch(() => null);
  if (!file) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }

  return NextResponse.json({ file: serializeFile(file) });
}

export async function DELETE(request: Request, context: RouteContext<"/[secret]/api/files/[id]">) {
  const { secret, id } = await context.params;
  const guard = await requireAdminApi(secret, request, true);
  if (!guard.ok) return guard.response;

  const file = await db.fileItem.findUnique({ where: { id } });
  if (!file) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }

  await deleteFile(file);
  await resolveReports(id);
  await logAudit("delete", file.originalName, getClientIp(request));

  return NextResponse.json({ ok: true });
}
