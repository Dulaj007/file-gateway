import { NextResponse } from "next/server";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth";
import { db } from "@/lib/db";
import { deleteFile } from "@/lib/delete-file";
import { getClientIp } from "@/lib/ipusage";
import { resolveReports } from "@/lib/reports";

const bodySchema = z.object({ action: z.enum(["keep", "disable", "delete", "reopen"]) });

// What the admin decides about a report. "keep" and "reopen" are only about this
// one, the others also settle every other report on the same file.
export async function POST(request: Request, context: RouteContext<"/[secret]/api/reports/[id]">) {
  const { secret, id } = await context.params;
  const guard = await requireAdminApi(secret, request, true);
  if (!guard.ok) return guard.response;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const report = await db.report.findUnique({ where: { id } });
  if (!report) return NextResponse.json({ error: "Report not found." }, { status: 404 });

  const { action } = parsed.data;
  if (action === "keep" || action === "reopen") {
    await db.report.update({
      where: { id },
      data: { resolvedAt: action === "keep" ? new Date() : null },
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "disable") {
    await db.fileItem.updateMany({
      where: { id: report.fileId },
      data: { downloadEnabled: false },
    });
  } else {
    const file = await db.fileItem.findUnique({ where: { id: report.fileId } });
    if (file && (await deleteFile(file))) {
      await logAudit("delete", file.originalName, getClientIp(request));
    }
  }
  await resolveReports(report.fileId);
  return NextResponse.json({ ok: true });
}
