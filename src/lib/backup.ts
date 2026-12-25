import { constants } from "node:fs";
import { copyFile, mkdir, readdir, rename, rm } from "node:fs/promises";
import path from "node:path";
import { db } from "@/lib/db";
import { getStoredFilePath } from "@/lib/storage";

const DATABASE = /^database-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}\.db$/;

export type BackupResult = { database: string; copied: number; removed: number; missing: string[] };

// Safe while the site is running. The folder holds the last few states of the
// database and one copy of the uploads. An upload never changes once it is stored,
// so only new ones are copied. Those that were deleted go from the backup too:
// whoever deletes a file expects it to be gone.
export async function runBackup(
  folder: string,
  { keep = 14, now = new Date() }: { keep?: number; now?: Date } = {}
): Promise<BackupResult> {
  const uploads = path.join(folder, "uploads");
  await mkdir(uploads, { recursive: true });

  // Before anything is written, so that every file the copy knows is also saved.
  const files = await db.fileItem.findMany({ select: { storedName: true } });
  const wanted = new Set(files.map((file) => file.storedName));
  const saved = new Set(await readdir(uploads));

  const missing: string[] = [];
  let copied = 0;
  for (const name of wanted) {
    if (saved.has(name)) continue;
    const draft = path.join(uploads, `${name}.part`);
    try {
      await copyFile(getStoredFilePath(name), draft, constants.COPYFILE_FICLONE);
      await rename(draft, path.join(uploads, name));
      copied++;
    } catch (error) {
      await rm(draft, { force: true });
      // Deleted a moment ago, or lost. The backup of the others must go on.
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      missing.push(name);
    }
  }
  const outdated = [...saved].filter((name) => !wanted.has(name));
  await Promise.all(outdated.map((name) => rm(path.join(uploads, name), { force: true })));

  const time = now.toISOString().slice(0, 19).replaceAll(":", "-");
  const database = path.join(folder, `database-${time}.db`);
  await rm(database, { force: true });
  await db.$executeRaw`VACUUM INTO ${database}`;

  const states = (await readdir(folder)).filter((name) => DATABASE.test(name)).sort();
  await Promise.all(
    states.slice(0, Math.max(0, states.length - keep)).map((name) => rm(path.join(folder, name)))
  );
  return { database, copied, removed: outdated.length, missing };
}
