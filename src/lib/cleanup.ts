import { readdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { db } from "@/lib/db";
import { deleteFile } from "@/lib/delete-file";
import { getSettings } from "@/lib/settings";
import { resolveUploadDir } from "@/lib/storage";

// A disk file just written by an in-flight upload has no FileItem row yet —
// saveUploadStream() writes the bytes to their final storedName *before*
// POST /api/upload creates the DB row (see storage.ts). Without this guard,
// a cleanup tick landing in that window would delete a file mid-upload.
// 15 minutes is generous for any realistic upload to finish, and matches
// the cron cadence, so it never meaningfully delays reclaiming real orphans.
const ORPHAN_MIN_AGE_MS = 15 * 60 * 1000;

export type CleanupResult = {
  expiredFilesDeleted: number;
  expiredSessionsDeleted: number;
  orphanFilesDeleted: number;
  logEntriesDeleted: number;
};

// Pure — kept separate from the directory scan so it's trivial to unit test.
export function findOrphanFileNames(
  diskEntries: { name: string; mtimeMs: number }[],
  knownStoredNames: ReadonlySet<string>,
  now: number,
  minAgeMs: number = ORPHAN_MIN_AGE_MS
): string[] {
  return diskEntries
    .filter(
      (entry) =>
        // Dotfiles (e.g. uploads/.gitkeep) are never something this app
        // writes — randomStoredName() never produces a dot-prefixed name —
        // so they're always placeholders or tooling metadata, not orphans.
        !entry.name.startsWith(".") &&
        !knownStoredNames.has(entry.name) &&
        now - entry.mtimeMs >= minAgeMs
    )
    .map((entry) => entry.name);
}

// Safe to run at any time, also twice at once: whatever is already gone is simply
// not counted.
export async function runCleanup(now: Date = new Date()): Promise<CleanupResult> {
  const expiredFiles = await db.fileItem.findMany({
    where: { expiresAt: { not: null, lte: now } },
    select: { id: true, storedName: true },
  });
  let expiredFilesDeleted = 0;
  for (const file of expiredFiles) {
    if (await deleteFile(file)) expiredFilesDeleted++;
  }

  const { count: expiredSessionsDeleted } = await db.downloadSession.deleteMany({
    where: { expiresAt: { lte: now } },
  });

  return {
    expiredFilesDeleted,
    expiredSessionsDeleted,
    orphanFilesDeleted: await deleteOrphans(now),
    logEntriesDeleted: await eraseOldAddresses(now),
  };
}

async function deleteOrphans(now: Date): Promise<number> {
  const uploadDir = resolveUploadDir();
  const names = await readdir(uploadDir).catch(() => []); // not there before the first upload
  const entries = await Promise.all(
    names.map(async (name) => {
      const info = await stat(path.join(uploadDir, name)).catch(() => null);
      return info?.isFile() ? [{ name, mtimeMs: info.mtimeMs }] : [];
    })
  );
  if (names.length === 0) return 0;

  const known = await db.fileItem.findMany({ select: { storedName: true } });
  const orphans = findOrphanFileNames(
    entries.flat(),
    new Set(known.map((file) => file.storedName)),
    now.getTime()
  );
  let deleted = 0;
  for (const name of orphans) {
    // One file that cannot be deleted must not keep the others from going.
    await rm(path.join(uploadDir, name), { force: true }).then(
      () => deleted++,
      (error) => console.error("[cleanup] could not delete", name, error)
    );
  }
  return deleted;
}

// An IP address is personal data. The privacy page names this period.
async function eraseOldAddresses(now: Date): Promise<number> {
  const { logRetentionDays } = await getSettings();
  const limit = new Date(now.getTime() - logRetentionDays * 24 * 60 * 60 * 1000);
  await db.fileItem.updateMany({
    where: { createdAt: { lt: limit }, NOT: { uploaderIp: "" } },
    data: { uploaderIp: "" },
  });
  await db.report.deleteMany({ where: { createdAt: { lt: limit }, NOT: { resolvedAt: null } } });
  await db.report.updateMany({
    where: { createdAt: { lt: limit }, NOT: { ip: "" } },
    data: { ip: "" },
  });
  const { count } = await db.auditLog.deleteMany({ where: { createdAt: { lt: limit } } });
  return count;
}
