import { NextResponse } from "next/server";
import { logAudit } from "@/lib/audit";
import { db } from "@/lib/db";
import { deleteFile } from "@/lib/delete-file";
import { getClientIp } from "@/lib/ipusage";
import { checkRateLimit, createRateLimiter } from "@/lib/ratelimit";
import { isDeleteKey } from "@/lib/upload";

const rateLimiter = createRateLimiter({ points: 30, duration: 60, blockDuration: 60 });

// For the person who uploaded the file. The key was in the answer to the upload,
// and only its hash is stored here.
export async function DELETE(request: Request, context: RouteContext<"/api/upload/[slug]">) {
  const { slug } = await context.params;
  const ip = getClientIp(request);
  if (!(await checkRateLimit(rateLimiter, ip))) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  const file = await db.fileItem.findUnique({ where: { publicSlug: slug } });
  if (!file || !isDeleteKey(file, request.headers.get("x-delete-key") ?? "")) {
    return NextResponse.json({ error: "This file does not exist any more." }, { status: 404 });
  }
  await deleteFile(file);
  await logAudit("delete", `${file.originalName} (by the uploader)`, ip);
  return NextResponse.json({ ok: true });
}
