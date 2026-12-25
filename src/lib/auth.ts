import { timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { getIronSession, type IronSession, type SessionOptions } from "iron-session";
import { db } from "@/lib/db";
import { readSecret } from "@/lib/env";
import { getSettings } from "@/lib/settings";
import { randomSlug } from "@/lib/slug";
import type { AdminUser } from "@/generated/prisma/client";

export type AdminSessionData = {
  username: string;
  /** AdminUser.sessionVersion when this session began. */
  version: number;
  csrfToken: string;
};
type Session = IronSession<AdminSessionData>;

const sessionOptions = (): SessionOptions => ({
  cookieName: "fg_admin_session",
  password: readSecret("SESSION_SECRET"),
  ttl: 60 * 60 * 24 * 7,
  cookieOptions: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  },
});

// Next.js only allows a cookie to be written in a route handler. A page may read
// the session but must not call save() or destroy().
export async function getSession(): Promise<Session> {
  return getIronSession<AdminSessionData>(await cookies(), sessionOptions());
}

export async function createAdminSession(admin: AdminUser): Promise<Session> {
  const session = await getSession();
  session.username = admin.username;
  session.version = admin.sessionVersion;
  session.csrfToken = randomSlug(24);
  await session.save();
  return session;
}

type SignedIn = { admin: AdminUser; session: Session; csrfToken: string };

// The cookie is sealed, but it stays valid for a week. Comparing it with the
// account makes a new password end every other session at once.
export const getSignedIn = cache(async (): Promise<SignedIn | null> => {
  const session = await getSession();
  if (!session.username || !session.csrfToken) return null;
  const admin = await db.adminUser.findUnique({ where: { username: session.username } });
  if (!admin || admin.sessionVersion !== session.version) return null;
  return { admin, session, csrfToken: session.csrfToken };
});

// A request forged by another site carries the cookie, but it cannot know the
// token that belongs to it.
export function verifyCsrf(session: Session, header: string | null): boolean {
  const [expected, given] = [Buffer.from(session.csrfToken ?? ""), Buffer.from(header ?? "")];
  return (
    expected.length > 0 && expected.length === given.length && timingSafeEqual(expected, given)
  );
}

// Every page of the dashboard calls this itself. A check in the layout is not
// enough: Next.js renders layout and page side by side, so the page's figures were
// part of the answer although the layout sent the visitor to the login.
export async function requireAdminPage(secret: string) {
  const settings = await getSettings();
  if (secret !== settings.adminSecretPath) notFound();
  const signedIn = await getSignedIn();
  if (!signedIn) redirect(`/${secret}/login`);
  return { settings, ...signedIn };
}

export type AdminApiGuard = ({ ok: true } & SignedIn) | { ok: false; response: NextResponse };

// The same for /[secret]/api/*. A wrong secret looks like an address that does not
// exist. Requests that change something also need the CSRF token.
export async function requireAdminApi(
  secret: string,
  request?: Request,
  requireCsrf = false
): Promise<AdminApiGuard> {
  const refuse = (error: string, status: number): AdminApiGuard => ({
    ok: false,
    response: NextResponse.json({ error }, { status }),
  });

  if (secret !== (await getSettings()).adminSecretPath) return refuse("Not found.", 404);
  const signedIn = await getSignedIn();
  if (!signedIn) return refuse("Your session has ended. Please sign in again.", 401);
  if (requireCsrf && !verifyCsrf(signedIn.session, request?.headers.get("x-csrf-token") ?? null)) {
    return refuse("Your session has changed. Reload the page and try again.", 403);
  }
  return { ok: true, ...signedIn };
}
