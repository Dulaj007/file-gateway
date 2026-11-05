import { beforeEach, describe, expect, it } from "vitest";
import { addArticles, addFile, configure } from "../../tests/fixtures";
import { db } from "./db";
import { getSetupNotes, getStats } from "./stats";

const now = new Date("2026-11-05T12:00:00Z");

beforeEach(async () => {
  await db.auditLog.deleteMany();
  await db.fileItem.deleteMany();
});

describe("the figures of the overview", () => {
  it("counts uploads and downloads for each of the last 30 days", async () => {
    for (const [action, date] of [
      ["download", "2026-11-05T00:00:00Z"],
      ["download", "2026-11-05T11:59:00Z"],
      ["download", "2026-11-04T23:59:59Z"],
      ["download", "2026-10-07T00:00:00Z"],
      ["download", "2026-10-06T23:59:59Z"], // a day too old
      ["upload", "2026-11-01T08:00:00Z"],
    ]) {
      await db.auditLog.create({ data: { action, createdAt: new Date(date) } });
    }
    const stats = await getStats(await configure(), now);
    expect(stats.downloads).toHaveLength(30);
    expect(stats.downloads[0]).toEqual({ day: "2026-10-07", count: 1 });
    expect(stats.downloads.slice(-2)).toEqual([
      { day: "2026-11-04", count: 1 },
      { day: "2026-11-05", count: 2 },
    ]);
    expect(stats.uploads.filter((day) => day.count > 0)).toEqual([{ day: "2026-11-01", count: 1 }]);
  });

  it("adds up the files and lists the popular ones", async () => {
    await addFile({ originalName: "a", downloadCount: 2, sizeBytes: 1000n });
    await addFile({ originalName: "b", downloadCount: 7, sizeBytes: 500n });
    await addFile({ originalName: "c", downloadEnabled: false });
    const stats = await getStats(await configure(), now);
    expect(stats.usedBytes).toBe(1507);
    expect(stats.files).toEqual({ total: 3, active: 2 });
    expect(stats.popular.map((file) => file.originalName)).toEqual(["b", "a"]);
  });
});

describe("the notes about the setup", () => {
  it("are empty once everything is in place", async () => {
    await addArticles();
    expect(await getSetupNotes(await configure())).toEqual([]);
  });

  it("name what keeps an article site from being used", async () => {
    await addArticles();
    await db.articlePage.updateMany({ where: { siteKey: "article2" }, data: { active: false } });
    const notes = await getSetupNotes(await configure({ article1Domain: "", mainDomain: "" }));
    expect(notes.map((note) => note.page)).toEqual(["domains", "domains", "articles"]);
    // With one stop only, the second site is not missed.
    expect(await getSetupNotes(await configure({ articleHops: 1 }))).toEqual([]);
  });
});
