import { db } from "@/lib/db";
import type { FileItem, Report } from "@/generated/prisma/client";

// People paste what they have: any of the links to the file, or just its end.
export async function findReportedFile(input: string): Promise<FileItem | null> {
  const slug = /([A-Za-z0-9_-]{6,64})\/?(?:[?#].*)?$/.exec(input.trim())?.[1];
  if (!slug) return null;
  const file = await db.fileItem.findUnique({ where: { publicSlug: slug } });
  if (file || slug.length !== 6) return file;

  // The number on the ticket. SQLite compares without regard to case here, so two
  // files could match. Then the number alone does not say which one is meant.
  const candidates = await db.fileItem.findMany({ where: { publicSlug: { startsWith: slug } } });
  const exact = candidates.filter((candidate) => candidate.publicSlug.startsWith(slug));
  return exact.length === 1 ? exact[0] : null;
}

type NewReport = Pick<Report, "reason" | "details" | "contact" | "ip">;

// Sending the form twice does not give the admin twice the work.
export async function recordReport(file: FileItem, report: NewReport): Promise<void> {
  const same = { fileId: file.id, ip: report.ip, reason: report.reason, resolvedAt: null };
  const existing = await db.report.findFirst({ where: same });
  if (existing) {
    await db.report.update({ where: { id: existing.id }, data: report });
  } else {
    await db.report.create({
      data: {
        fileId: file.id,
        fileName: file.originalName,
        publicSlug: file.publicSlug,
        ...report,
      },
    });
  }
}

// Once a file is dealt with, so is everything that was reported about it.
export async function resolveReports(fileId: string): Promise<void> {
  await db.report.updateMany({
    where: { fileId, resolvedAt: null },
    data: { resolvedAt: new Date() },
  });
}
