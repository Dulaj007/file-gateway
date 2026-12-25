import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { afterEach, beforeEach, expect, it } from "vitest";
import { PrismaClient } from "@/generated/prisma/client";
import { addFile } from "../../tests/fixtures";
import { runBackup } from "./backup";
import { db } from "./db";
import { deleteFile } from "./delete-file";
import { getStoredFilePath } from "./storage";

let folder: string;
beforeEach(async () => {
  await db.fileItem.deleteMany();
  folder = await mkdtemp(path.join(tmpdir(), "file-gateway-backup-"));
});
afterEach(() => rm(folder, { recursive: true, force: true }));

const uploads = async () => (await readdir(path.join(folder, "uploads"))).sort();

it("saves the database and the uploads, and follows what is deleted", async () => {
  const [one, two] = [await addFile({}, "first"), await addFile({}, "second")];
  const first = await runBackup(folder);
  expect(first).toMatchObject({ copied: 2, removed: 0, missing: [] });
  expect(await readFile(path.join(folder, "uploads", two.storedName), "utf8")).toBe("second");

  const adapter = new PrismaBetterSqlite3({ url: `file:${first.database}` });
  const copy = new PrismaClient({ adapter });
  expect(await copy.fileItem.count()).toBe(2);
  await copy.$disconnect();

  await deleteFile(one);
  const three = await addFile({}, "third");
  expect(await runBackup(folder)).toMatchObject({ copied: 1, removed: 1 });
  expect(await uploads()).toEqual([two.storedName, three.storedName].sort());
});

it("goes on if a file is missing on disk", async () => {
  const [lost] = [await addFile(), await addFile()];
  await rm(getStoredFilePath(lost.storedName));
  expect(await runBackup(folder)).toMatchObject({ copied: 1, missing: [lost.storedName] });
  expect(await uploads()).toHaveLength(1);
});

it("keeps the newest states of the database", async () => {
  for (const day of [1, 2, 3, 4]) {
    await runBackup(folder, { keep: 2, now: new Date(Date.UTC(2026, 10, day)) });
  }
  expect((await readdir(folder)).filter((name) => name.endsWith(".db")).sort()).toEqual([
    "database-2026-11-03T00-00-00.db",
    "database-2026-11-04T00-00-00.db",
  ]);
});
