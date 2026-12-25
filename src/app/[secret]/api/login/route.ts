import { NextResponse } from "next/server";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { createAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { getClientIp } from "@/lib/ipusage";
import { verifyPassword } from "@/lib/password";
import { checkRateLimit, createRateLimiter } from "@/lib/ratelimit";
import { readJson } from "@/lib/read-json";
import { getSettings } from "@/lib/settings";

const bodySchema = z.object({
  username: z.string().min(1).max(200),
  password: z.string().min(1).max(1000),
});

const FIFTEEN_MINUTES = 15 * 60;
const attempts = createRateLimiter({
  points: 5,
  duration: FIFTEEN_MINUTES,
  blockDuration: FIFTEEN_MINUTES,
});

export async function POST(request: Request, context: RouteContext<"/[secret]/api/login">) {
  const { secret } = await context.params;
  if (secret !== (await getSettings()).adminSecretPath) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const ip = getClientIp(request);
  if (!(await checkRateLimit(attempts, ip))) {
    return NextResponse.json(
      { error: "Too many attempts. Try again in 15 minutes." },
      { status: 429 }
    );
  }

  const parsed = bodySchema.safeParse(await readJson(request));
  const { username = "", password = "" } = parsed.data ?? {};
  const admin = await db.adminUser.findUnique({ where: { username } });
  if (!(await verifyPassword(admin?.passwordHash, password)) || !admin) {
    await logAudit("login_failed", admin?.username ?? "unknown account", ip);
    return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
  }

  await attempts.delete(ip); // only failed attempts count
  const session = await createAdminSession(admin);
  await logAudit("admin_login", admin.username, ip);
  return NextResponse.json({ ok: true, csrfToken: session.csrfToken });
}
