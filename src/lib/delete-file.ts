import { rm } from "node:fs/promises";
import { db } from "@/lib/db";
import { getStoredFilePath } from "@/lib/storage";

// The row goes first: from that moment on no link leads to the file any more. If
// the disk refuses, the cleanup job finds the leftover and tries again.
// False if someone else has already deleted it.
export async function deleteFile(file: { id: string; storedName: string }): Promise<boolean> {
  const { count } = await db.fileItem.deleteMany({ where: { id: file.id } });
  await rm(getStoredFilePath(file.storedName), { force: true }).catch((error) => {
    console.error("[delete] left on disk for the cleanup job:", file.storedName, error);
  });
  return count > 0;
}
