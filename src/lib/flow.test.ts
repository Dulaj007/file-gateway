import { rm } from "node:fs/promises";
import { beforeEach, describe, expect, it } from "vitest";
import { addArticles, addFile, configure, site } from "../../tests/fixtures";
import { db } from "./db";
import {
  advanceSession,
  completeSession,
  openTicket,
  peekSession,
  redeemDownloadToken,
  startSession,
} from "./flow";
import { getStoredFilePath } from "./storage";
import { signStartTicket } from "./tokens";

const IP = "203.0.113.7";
const tokenIn = (url: string) => new URL(url).searchParams.get("g")!;
const downloadTokenIn = (url: string) => new URL(url).searchParams.get("dl")!;

async function start(publicSlug: string) {
  const ticket = (await openTicket(publicSlug))!.ticket;
  const result = await startSession(site, { publicSlug, ticket }, IP);
  if (!result.ok) throw new Error(result.reason);
  return result.nextUrl;
}

async function next(url: string) {
  const result = await advanceSession(site, tokenIn(url));
  if (!result.ok) throw new Error(result.reason);
  return result.nextUrl;
}

async function reachDownload(publicSlug: string) {
  const final = await next(await next(await start(publicSlug)));
  const done = await completeSession(site, tokenIn(final));
  if (!done.ok) throw new Error(done.reason);
  return { final, downloadUrl: done.downloadUrl };
}

beforeEach(async () => {
  await configure();
  await addArticles();
});

describe("the way to the file", () => {
  it("leads over both article sites to the final page and the file", async () => {
    const file = await addFile();
    const first = await start(file.publicSlug);
    expect(first).toMatch(/^https:\/\/one\.test\/article1-post\?g=/);
    const second = await next(first);
    expect(second).toMatch(/^https:\/\/two\.test\/article2-post\?g=/);
    const final = await next(second);
    expect(final).toContain(`https://main.test/dl/${file.finalSlug}?g=`);

    const done = await completeSession(site, tokenIn(final));
    expect(done.ok && done.downloadUrl).toContain(`https://main.test/api/file/${file.id}?dl=`);
  });

  it("leaves out an article site that has no article or no domain", async () => {
    const file = await addFile();
    await db.articlePage.updateMany({ where: { siteKey: "article1" }, data: { active: false } });
    expect(await start(file.publicSlug)).toContain("https://two.test/");
    await configure({ article2Domain: "" });
    expect(await start(file.publicSlug)).toContain("https://main.test/dl/");
  });

  it("goes on if the next article is switched off while someone is reading", async () => {
    const file = await addFile();
    const first = await start(file.publicSlug);
    await db.articlePage.updateMany({ where: { siteKey: "article2" }, data: { active: false } });
    expect(await next(first)).toContain("https://main.test/dl/");
  });

  it("keeps its stops when the number of articles is changed meanwhile", async () => {
    const file = await addFile();
    const first = await start(file.publicSlug);
    await configure({ articleHops: 1 });
    expect(await next(first)).toContain("https://two.test/");
  });

  it("does not begin for a file that is gone, switched off or expired", async () => {
    const gone = await addFile();
    await rm(getStoredFilePath(gone.storedName));
    const off = await addFile({ downloadEnabled: false });
    const expired = await addFile({ expiresAt: new Date(Date.now() - 1000) });
    for (const file of [gone, off, expired]) {
      expect(await openTicket(file.publicSlug)).toBeNull();
    }
  });
});

describe("the timers", () => {
  it("refuses a start without a ticket, or with the ticket of another file", async () => {
    const [file, other] = [await addFile(), await addFile()];
    const ticket = (await openTicket(other.publicSlug))!.ticket;
    for (const input of [{}, { ticket }, { ticket: "nonsense" }]) {
      const result = await startSession(site, { publicSlug: file.publicSlug, ...input }, IP);
      expect(result).toMatchObject({ ok: false, status: 403 });
    }
  });

  it("refuses every step before its time and says how long to wait", async () => {
    await configure({ timerStartSeconds: 5, timerArticleSeconds: 8, timerFinalSeconds: 6 });
    const { publicSlug } = await addFile();
    const early = await startSession(
      site,
      { publicSlug, ticket: (await openTicket(publicSlug))!.ticket },
      IP
    );
    expect(early).toMatchObject({ ok: false, status: 425, waitSeconds: 5 });

    const ticket = await signStartTicket({ slug: publicSlug, at: Date.now() - 5000 });
    const started = await startSession(site, { publicSlug, ticket }, IP);
    if (!started.ok) throw new Error(started.reason);

    let url = started.nextUrl;
    const wait = (ms: number) =>
      db.downloadSession.updateMany({ data: { stepStartedAt: new Date(Date.now() - ms) } });
    for (let stop = 0; stop < 2; stop++) {
      expect(await advanceSession(site, tokenIn(url))).toMatchObject({
        status: 425,
        waitSeconds: 8,
      });
      await wait(8000);
      url = await next(url);
    }
    expect(await completeSession(site, tokenIn(url))).toMatchObject({
      status: 425,
      waitSeconds: 6,
    });
    await wait(6000);
    expect(await completeSession(site, tokenIn(url))).toMatchObject({ ok: true });
  });
});

describe("tokens", () => {
  it("work for one of several requests at the same time, and never again", async () => {
    const file = await addFile();
    const token = tokenIn(await start(file.publicSlug));
    const results = await Promise.all([1, 2, 3, 4, 5].map(() => advanceSession(site, token)));
    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(await advanceSession(site, token)).toMatchObject({
      ok: false,
      restartUrl: `https://main.test/d/${file.publicSlug}`,
    });
  });

  it("of an article do not open the download, and the last one leads nowhere else", async () => {
    const file = await addFile();
    const first = await start(file.publicSlug);
    expect((await completeSession(site, tokenIn(first))).ok).toBe(false);
    const final = await next(await next(first));
    expect((await advanceSession(site, tokenIn(final))).ok).toBe(false);
    expect(await peekSession(tokenIn(final))).toMatchObject({ ok: true, stop: "final" });
  });
});

describe("the download", () => {
  it("is counted once, can be resumed by the same visitor and by nobody else", async () => {
    const file = await addFile();
    const { final, downloadUrl } = await reachDownload(file.publicSlug);
    const token = downloadTokenIn(downloadUrl);

    expect(await redeemDownloadToken(file.id, token, IP)).toMatchObject({ ok: true, first: true });
    expect(await redeemDownloadToken(file.id, token, IP)).toMatchObject({ ok: true, first: false });
    expect(await redeemDownloadToken(file.id, token, "198.51.100.9")).toMatchObject({
      ok: false,
      status: 403,
    });
    expect((await db.fileItem.findUniqueOrThrow({ where: { id: file.id } })).downloadCount).toBe(1);
    // The visit is over: the final page cannot hand out further links.
    expect((await completeSession(site, tokenIn(final))).ok).toBe(false);
  });

  it("is refused for another file and after the file was switched off", async () => {
    const [file, other] = [await addFile(), await addFile()];
    const token = downloadTokenIn((await reachDownload(file.publicSlug)).downloadUrl);
    expect((await redeemDownloadToken(other.id, token, IP)).ok).toBe(false);
    await db.fileItem.update({ where: { id: file.id }, data: { downloadEnabled: false } });
    expect(await redeemDownloadToken(file.id, token, IP)).toMatchObject({ ok: false, status: 410 });
  });
});
