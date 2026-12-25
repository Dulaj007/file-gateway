import {
  articleDomain,
  pickRandomActiveArticleSlug,
  readyArticleSites,
  type ArticleSiteKey,
} from "@/lib/articles";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { randomSlug } from "@/lib/slug";
import { storedFileExists } from "@/lib/storage";
import {
  DOWNLOAD_TOKEN_TTL_MS,
  signDownloadToken,
  signStartTicket,
  signStepToken,
  verifyDownloadToken,
  verifyStartTicket,
  verifyStepToken,
} from "@/lib/tokens";
import type { RequestSite } from "@/lib/url";
import type { DownloadSession, FileItem, Setting } from "@/generated/prisma/client";

const SESSION_TTL_MS = 20 * 60 * 1000;

// The browser counts whole seconds, the server milliseconds. This much is
// forgiven so nobody is turned away for pressing the button on the dot.
const TIMER_GRACE_MS = 750;

export type Stop = ArticleSiteKey | "final";

export type Refusal = {
  ok: false;
  status: 403 | 404 | 410 | 425 | 503;
  reason: string;
  waitSeconds?: number;
  restartUrl?: string;
};

const INVALID: Refusal = {
  ok: false,
  status: 403,
  reason: "This link is invalid or has expired.",
};

export function isFileDownloadable(file: FileItem, now = Date.now()): boolean {
  if (file.status !== "active" || !file.downloadEnabled) return false;
  return !file.expiresAt || file.expiresAt.getTime() > now;
}

// Looks at the disk as well: nobody should wait through every timer to find out
// at the end that the file itself is gone.
export async function findDownloadableFile(
  where: { publicSlug: string } | { id: string }
): Promise<FileItem | null> {
  const file = await db.fileItem.findUnique({ where });
  if (!file || !isFileDownloadable(file)) return null;
  return (await storedFileExists(file.storedName)) ? file : null;
}

// The start of the link serves as the number of the ticket. The dashboard finds a
// file by it, for example when someone writes in about "ticket boUx5b".
export const ticketCode = (file: FileItem) => file.publicSlug.slice(0, 6);

// What a visitor on the way to the file may know about it.
export function describeFile(file: FileItem) {
  return {
    code: ticketCode(file),
    name: file.originalName,
    sizeBytes: Number(file.sizeBytes),
    category: file.category,
  };
}

// ---- Stops and timers

export function stopsOf(session: Pick<DownloadSession, "stops">): Stop[] {
  return session.stops.split(",") as Stop[];
}

export function currentStop(session: Pick<DownloadSession, "stops" | "currentStep">): Stop {
  return stopsOf(session)[session.currentStep - 2] ?? "final";
}

export function timerSecondsFor(stop: Stop, settings: Setting): number {
  return stop === "final" ? settings.timerFinalSeconds : settings.timerArticleSeconds;
}

export function remainingSeconds(startedAt: number, seconds: number, now = Date.now()): number {
  return Math.max(0, Math.ceil((startedAt + seconds * 1000 - now) / 1000));
}

function tooEarly(startedAt: number, seconds: number): Refusal | null {
  const left = startedAt + seconds * 1000 - Date.now();
  if (left <= TIMER_GRACE_MS) return null;
  const waitSeconds = Math.ceil(left / 1000);
  return {
    ok: false,
    status: 425,
    reason: `Please wait ${waitSeconds} more seconds.`,
    waitSeconds,
  };
}

// ---- Addresses

function startUrl(site: RequestSite, settings: Setting, publicSlug: string): string {
  return `${site.protocol}://${settings.mainDomain || site.host}/d/${publicSlug}`;
}

// The address of a stop, without its token. Null if the stop cannot be reached
// any more, for example because its last article was switched off a moment ago.
async function stopUrl(
  site: RequestSite,
  settings: Setting,
  stop: Stop,
  file: FileItem
): Promise<string | null> {
  if (stop === "final") {
    const host = settings.middleDomain || settings.mainDomain || site.host;
    return `${site.protocol}://${host}/dl/${file.finalSlug}`;
  }
  const domain = articleDomain(stop, settings);
  const slug = domain ? await pickRandomActiveArticleSlug(stop) : null;
  // Posts live at the root of an article site, as on any blog. proxy.ts maps the
  // address to /article/[slug] when the site is served by this app.
  return slug ? `${site.protocol}://${domain}/${slug}` : null;
}

// ---- The steps

export type Ticket = { ticket: string; seconds: number; steps: number; file: FileItem };

// Called when a start page opens, before anything is counted or stored.
export async function openTicket(publicSlug: string): Promise<Ticket | null> {
  const file = await findDownloadableFile({ publicSlug });
  if (!file) return null;
  const settings = await getSettings();
  const ticket = await signStartTicket({ slug: publicSlug, at: Date.now() });
  const steps = (await readyArticleSites(settings)).length + 2; // this page and the last one
  return { ticket, seconds: settings.timerStartSeconds, steps, file };
}

export async function startSession(
  site: RequestSite,
  input: { publicSlug: string; ticket?: string; ticketOptional?: boolean },
  visitorIp: string | null
): Promise<{ ok: true; nextUrl: string } | Refusal> {
  const file = await findDownloadableFile({ publicSlug: input.publicSlug });
  if (!file) return { ...INVALID, status: 404 };
  const settings = await getSettings();

  if (input.ticket !== undefined || !input.ticketOptional) {
    const ticket = input.ticket ? await verifyStartTicket(input.ticket) : null;
    if (!ticket || ticket.slug !== input.publicSlug) {
      return { ...INVALID, restartUrl: startUrl(site, settings, input.publicSlug) };
    }
    const early = tooEarly(ticket.at, settings.timerStartSeconds);
    if (early) return early;
  }

  const stops: Stop[] = [...(await readyArticleSites(settings)), "final"];
  const url = await stopUrl(site, settings, stops[0], file);
  if (!url) return unavailable();

  const session = await db.downloadSession.create({
    data: {
      fileId: file.id,
      stops: stops.join(","),
      currentStep: 2,
      nonce: randomSlug(16),
      visitorIp,
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    },
  });
  return { ok: true, nextUrl: `${url}?g=${await tokenFor(session)}` };
}

function unavailable(): Refusal {
  return {
    ok: false,
    status: 503,
    reason: "This link is temporarily unavailable. Please try again later.",
  };
}

function tokenFor(session: DownloadSession): Promise<string> {
  return signStepToken({ sid: session.id, step: session.currentStep, nonce: session.nonce });
}

export type PeekResult =
  | { ok: true; session: DownloadSession; file: FileItem; stop: Stop }
  | { ok: false; publicSlug?: string };

// Read-only: does this token match the state its session is in right now? The
// token has to carry both the current step and the current nonce. The nonce
// changes with every advance, so an old token fails even if its step looks right.
//
// A token that once was genuine also returns the slug it belonged to, so the
// visitor can be offered a way back to the start.
export async function peekSession(token: string): Promise<PeekResult> {
  const payload = await verifyStepToken(token);
  if (!payload) return { ok: false };

  const session = await db.downloadSession.findUnique({ where: { id: payload.sid } });
  if (!session) return { ok: false };
  const file = await findDownloadableFile({ id: session.fileId });
  if (!file) return { ok: false };

  const live =
    !session.completed &&
    session.expiresAt.getTime() > Date.now() &&
    session.currentStep === payload.step &&
    session.nonce === payload.nonce;
  if (!live) return { ok: false, publicSlug: file.publicSlug };

  return { ok: true, session, file, stop: currentStop(session) };
}

async function refusePeek(site: RequestSite, peek: PeekResult & { ok: false }): Promise<Refusal> {
  if (!peek.publicSlug) return INVALID;
  return { ...INVALID, restartUrl: startUrl(site, await getSettings(), peek.publicSlug) };
}

export async function advanceSession(
  site: RequestSite,
  token: string
): Promise<{ ok: true; nextUrl: string } | Refusal> {
  const peek = await peekSession(token);
  if (!peek.ok) return refusePeek(site, peek);
  const { session, file, stop } = peek;
  // The last stop leads to the file, not to another page: see completeSession.
  if (stop === "final") return INVALID;

  const settings = await getSettings();
  const early = tooEarly(session.stepStartedAt.getTime(), timerSecondsFor(stop, settings));
  if (early) return early;

  // The way ahead is worked out first. If a stop has disappeared it is skipped,
  // and nothing about the session has changed yet if there is no way at all.
  const stops = stopsOf(session);
  let index = session.currentStep - 1;
  let url = await stopUrl(site, settings, stops[index], file);
  while (!url && index < stops.length - 1) {
    index += 1;
    url = await stopUrl(site, settings, stops[index], file);
  }
  if (!url) return unavailable();

  // Claim the step in one statement. Of several requests with the same token,
  // exactly one finds the old nonce still in place.
  const next = { currentStep: index + 2, nonce: randomSlug(16), stepStartedAt: new Date() };
  const claim = await db.downloadSession.updateMany({
    where: { id: session.id, currentStep: session.currentStep, nonce: session.nonce },
    data: next,
  });
  if (claim.count === 0) return refusePeek(site, { ok: false, publicSlug: file.publicSlug });

  return { ok: true, nextUrl: `${url}?g=${await tokenFor({ ...session, ...next })}` };
}

export async function completeSession(
  site: RequestSite,
  token: string
): Promise<{ ok: true; downloadUrl: string } | Refusal> {
  const peek = await peekSession(token);
  if (!peek.ok) return refusePeek(site, peek);
  if (peek.stop !== "final") return INVALID;

  const settings = await getSettings();
  const early = tooEarly(peek.session.stepStartedAt.getTime(), settings.timerFinalSeconds);
  if (early) return early;

  const dl = await signDownloadToken({ sid: peek.session.id, fileId: peek.file.id });
  const host = settings.mainDomain || site.host;
  return { ok: true, downloadUrl: `${site.protocol}://${host}/api/file/${peek.file.id}?dl=${dl}` };
}

// ---- The file

export type Redeemed = { ok: true; file: FileItem; sessionId: string; first: boolean };

// The first request with a download token claims the session for its own address.
// From then on the same address may come back with the same token to resume or to
// fetch the file in several pieces. Everyone else is refused, so the link that
// ends up in a chat is worth nothing.
export async function redeemDownloadToken(
  fileIdFromUrl: string,
  token: string,
  ip: string
): Promise<Redeemed | Refusal> {
  const payload = await verifyDownloadToken(token);
  if (!payload || payload.fileId !== fileIdFromUrl) return INVALID;

  const file = await findDownloadableFile({ id: payload.fileId });
  if (!file) return { ok: false, status: 410, reason: "This file is no longer available." };

  const now = Date.now();
  const claim = await db.downloadSession.updateMany({
    where: {
      id: payload.sid,
      fileId: payload.fileId,
      completed: false,
      expiresAt: { gt: new Date(now) },
    },
    data: {
      completed: true,
      downloadIp: ip,
      // Keeps the row for as long as the token can be used to resume.
      expiresAt: new Date(now + DOWNLOAD_TOKEN_TTL_MS),
    },
  });
  if (claim.count > 0) {
    await db.fileItem.update({ where: { id: file.id }, data: { downloadCount: { increment: 1 } } });
    return { ok: true, file, sessionId: payload.sid, first: true };
  }

  const session = await db.downloadSession.findUnique({ where: { id: payload.sid } });
  if (session?.completed && session.downloadIp === ip && session.expiresAt.getTime() > now) {
    return { ok: true, file, sessionId: payload.sid, first: false };
  }
  return {
    ok: false,
    status: 403,
    reason: "This download link has already been used. Open the original link to get a new one.",
  };
}
