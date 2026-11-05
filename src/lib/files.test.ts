import { beforeEach, describe, expect, it } from "vitest";
import { addFile, configure, site } from "../../tests/fixtures";
import { db } from "./db";
import { fileQuerySchema, listFiles } from "./files";

const search = async (query: Record<string, string>) =>
  listFiles(fileQuerySchema.parse(query), await configure(), site);
const names = async (query: Record<string, string>) =>
  (await search(query)).files.map((file) => file.originalName);

const DAY = 86_400_000;
const inDays = (days: number) => new Date(Date.now() + days * DAY);

beforeEach(async () => {
  await db.fileItem.deleteMany();
});

describe("the list of files", () => {
  it("is found by name, link and ticket number", async () => {
    await addFile({ originalName: "Ella.jpg", publicSlug: "abcdef_1234567890xyzA" });
    await addFile({ originalName: "Galle.jpg" });
    for (const query of [
      "ella",
      "abcdef",
      "abcdef_1234567890xyzA",
      "https://main.test/d/abcdef_1234567890xyzA",
      "https://go.test/abcdef_1234567890xyzA",
    ]) {
      expect(await names({ query }), query).toEqual(["Ella.jpg"]);
    }
    expect(await names({ query: "100%" })).toEqual([]);
  });

  it("knows three states, and a file is in exactly one of them", async () => {
    await addFile({ originalName: "open", expiresAt: inDays(1) });
    await addFile({ originalName: "endless" });
    await addFile({ originalName: "off", downloadEnabled: false });
    await addFile({ originalName: "over", expiresAt: inDays(-1) });
    await addFile({ originalName: "over and off", expiresAt: inDays(-1), downloadEnabled: false });
    expect((await names({ status: "active" })).sort()).toEqual(["endless", "open"]);
    expect(await names({ status: "disabled" })).toEqual(["off"]);
    expect((await names({ status: "expired" })).sort()).toEqual(["over", "over and off"]);
    // Endless files come last when it is about what ends soonest.
    expect((await names({ sort: "expiry", status: "active" }))[0]).toBe("open");
  });

  it("goes back to the last page that still has files", async () => {
    for (let i = 0; i < 21; i++) await addFile({ originalName: `${i}` });
    expect(await search({ page: "2" })).toMatchObject({ page: 2, pages: 2, total: 21 });
    await db.fileItem.deleteMany({ where: { originalName: "0" } });
    const list = await search({ page: "2" });
    expect(list).toMatchObject({ page: 1, pages: 1 });
    expect(list.files).toHaveLength(20);
  });
});
