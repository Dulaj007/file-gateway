import { NextResponse } from "next/server";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { createAdminSession, requireAdminApi } from "@/lib/auth";
import { db } from "@/lib/db";
import { getClientIp } from "@/lib/ipusage";
import { hashPassword, MIN_PASSWORD_LENGTH, verifyPassword } from "@/lib/password";
import { checkRateLimit, createRateLimiter } from "@/lib/ratelimit";

const bodySchema = z.object({
  currentPassword: z.string().max(1000),
  newPassword: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters.`)
    .max(1000),
});

const attempts = createRateLimiter({ points: 5, duration: 15 * 60 });

// Sets a new password and signs out every other device.
export async function PUT(request: Request, context: RouteContext<"/[secret]/api/account">) {
  const { secret } = await context.params;
  const guard = await requireAdminApi(secret, request, true);
  if (!guard.ok) return guard.response;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const { currentPassword, newPassword } = parsed.data;
  const { admin } = guard;

  // Someone at an unlocked computer must not be able to try out passwords.
  if (!(await checkRateLimit(attempts, admin.username))) {
    return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 });
  }
  if (!(await verifyPassword(admin.passwordHash, currentPassword))) {
    return NextResponse.json({ error: "The current password is not right." }, { status: 400 });
  }
  await attempts.delete(admin.username);

  const updated = await db.adminUser.update({
    where: { id: admin.id },
    data: {
      passwordHash: await hashPassword(newPassword),
      sessionVersion: { increment: 1 },
    },
  });
  const session = await createAdminSession(updated);
  await logAudit("password_changed", admin.username, getClientIp(request));
  return NextResponse.json({ ok: true, csrfToken: session.csrfToken });
}
