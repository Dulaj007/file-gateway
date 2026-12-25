import { NextResponse } from "next/server";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { getClientIp } from "@/lib/ipusage";
import { checkRateLimit, createRateLimiter } from "@/lib/ratelimit";
import { readJson } from "@/lib/read-json";
import { REPORT_REASONS, type ReportReason } from "@/lib/report-reasons";
import { findReportedFile, recordReport } from "@/lib/reports";

const text = (max: number) => z.string().trim().max(max, `Please keep it under ${max} characters.`);

const bodySchema = z.object({
  file: text(500).min(1, "Add the link of the file."),
  reason: z.enum(Object.keys(REPORT_REASONS) as [ReportReason, ...ReportReason[]], {
    error: "Choose a reason.",
  }),
  details: text(3000).min(10, "Please say a little more about it."),
  contact: z.union([z.literal(""), z.email("This does not look like an email address.").max(200)]),
  website: z.string().optional(), // people cannot see it, see report-form.tsx
});

const limiter = createRateLimiter({ points: 10, duration: 60 * 60 });

export async function POST(request: Request) {
  const refuse = (error: string, status: number, field?: string) =>
    NextResponse.json({ error, field }, { status });

  const parsed = bodySchema.safeParse(await readJson(request));
  if (!parsed.success) {
    const [issue] = parsed.error.issues;
    return refuse(issue.message, 400, issue.path[0]?.toString());
  }
  const { file: link, website, ...report } = parsed.data;
  if (website) return refuse("That did not work.", 400);

  const ip = getClientIp(request);
  if (!(await checkRateLimit(limiter, ip))) {
    return refuse("Too many reports from your network. Please write an email instead.", 429);
  }
  const file = await findReportedFile(link);
  if (!file)
    return refuse("There is no file under this link. It may be gone already.", 404, "file");

  await recordReport(file, { ...report, ip });
  await logAudit("report", file.originalName, ip);
  return NextResponse.json({ ok: true });
}
