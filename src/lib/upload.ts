import { createHash, timingSafeEqual } from "node:crypto";
import { rm } from "node:fs/promises";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as WebStream } from "node:stream/web";
import Busboy from "busboy";
import { db } from "@/lib/db";
import { computeExpiresAt, expiryChoices, type Expiry } from "@/lib/expiry";
import { cleanFileName } from "@/lib/filename";
import { evaluateIpQuota, getIpUsageToday } from "@/lib/ipusage";
import { randomSlug } from "@/lib/slug";
import {
  getDiskFreeBytes,
  getStorageUsedBytes,
  saveUploadStream,
  UploadRejected,
  wouldExceedStorageCap,
  type SavedUpload,
} from "@/lib/storage";
import type { FileItem, Prisma, Setting } from "@/generated/prisma/client";

const DISK_RESERVE_BYTES = 256n * 1024n * 1024n;
// Boundaries, headers and the small fields around the file.
const FORM_OVERHEAD_BYTES = 16 * 1024;

const FULL = "There is no space left at the moment. Please try again later.";

// ---- Admission

// Uploads that are still running have no row in the database yet. Their declared
// size is kept here, so ten uploads at once cannot all pass the same check.
type Running = { ip: string; bytes: bigint };
const running = new Set<Running>();

const sum = (items: Running[]) => items.reduce((total, { bytes }) => total + bytes, 0n);

async function check(
  client: Prisma.TransactionClient,
  settings: Setting,
  ip: string,
  incoming: bigint,
  others: Running[]
) {
  const used = (await getStorageUsedBytes(client)) + sum(others);
  if (wouldExceedStorageCap(used, incoming, settings.storageCapBytes)) {
    throw new UploadRejected(507, FULL);
  }
  const usage = await getIpUsageToday(client, ip);
  const own = others.filter((other) => other.ip === ip);
  const quota = evaluateIpQuota(
    { uploadCount: usage.uploadCount + own.length, totalBytes: usage.totalBytes + sum(own) },
    incoming,
    settings
  );
  if (!quota.ok) throw new UploadRejected(429, quota.reason);
}

// Says no before the file is sent, if that can already be told. Returns a
// function that gives the reserved space back.
export async function admitUpload(
  settings: Setting,
  ip: string,
  declaredBytes: number
): Promise<() => void> {
  const largest = [settings.imageMaxBytes, settings.videoMaxBytes, settings.zipMaxBytes].reduce(
    (a, b) => (a > b ? a : b)
  );
  if (BigInt(declaredBytes) > largest + BigInt(FORM_OVERHEAD_BYTES)) {
    throw new UploadRejected(413, "This file is larger than allowed.");
  }

  const entry: Running = { ip, bytes: BigInt(Math.max(0, declaredBytes - FORM_OVERHEAD_BYTES)) };
  const others = [...running];
  running.add(entry); // before the first await, so the next request already sees it
  try {
    await check(db, settings, ip, entry.bytes, others);
    if ((await getDiskFreeBytes()) - sum([...running]) < DISK_RESERVE_BYTES) {
      throw new UploadRejected(507, FULL);
    }
  } catch (error) {
    running.delete(entry);
    throw error;
  }
  return () => running.delete(entry);
}

// ---- Receiving

export type ReceivedUpload = { saved: SavedUpload; name: string; fields: Map<string, string> };

export async function receiveUpload(
  body: ReadableStream<Uint8Array>,
  contentType: string,
  settings: Setting
): Promise<ReceivedUpload> {
  let parser: Busboy.Busboy;
  try {
    parser = Busboy({
      headers: { "content-type": contentType },
      // Browsers send names as UTF-8. Busboy reads them as Latin-1 by default,
      // which garbles every name that is not plain English.
      defParamCharset: "utf8",
      limits: { files: 1, fields: 10, fieldSize: 1000, parts: 12 },
    });
  } catch {
    throw new UploadRejected(415, "Send the file as multipart/form-data.");
  }

  const fields = new Map<string, string>();
  let name = "";
  let saving: Promise<SavedUpload> | undefined;

  parser.on("field", (key, value) => fields.set(key, value));
  parser.on("file", (_field, stream, info) => {
    name = info.filename ?? "";
    saving = saveUploadStream(
      stream,
      {
        image: Number(settings.imageMaxBytes),
        video: Number(settings.videoMaxBytes),
        zip: Number(settings.zipMaxBytes),
      },
      settings.bandwidthLimitKBps
    );
    // A refused file ends the whole request, there is no use in reading on.
    saving.catch((error) => parser.destroy(error));
  });

  try {
    // Also settles if the visitor goes away in the middle: the parser is then
    // destroyed, its file stream ends with an error, and the part on disk is removed.
    await pipeline(Readable.fromWeb(body as WebStream<Uint8Array>), parser);
  } catch (error) {
    const refused = await saving?.then(removeSaved, (reason: unknown) => reason);
    if (refused instanceof UploadRejected) throw refused;
    if (error instanceof UploadRejected) throw error;
    throw new UploadRejected(400, "The upload was interrupted.");
  }
  if (!saving) throw new UploadRejected(400, "No file provided.");
  const saved = await saving;
  return { saved, name: cleanFileName(name, saved.ext), fields };
}

export async function removeSaved(saved: SavedUpload): Promise<void> {
  await rm(saved.filePath, { force: true });
}

// ---- Recording

const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");

export async function recordUpload(
  settings: Setting,
  ip: string,
  { saved, name, fields }: ReceivedUpload
): Promise<{ file: FileItem; deleteKey: string }> {
  const wanted = fields.get("expiry") as Expiry;
  const expiry = expiryChoices(settings.defaultExpiry).includes(wanted)
    ? wanted
    : settings.defaultExpiry;
  const deleteKey = randomSlug(24);

  // Checked again now that the real size is known, in the same transaction that
  // adds the row. Transactions run one after the other, so the sums are exact.
  const file = await db.$transaction(async (tx) => {
    await check(tx, settings, ip, BigInt(saved.sizeBytes), []);
    return tx.fileItem.create({
      data: {
        publicSlug: randomSlug(),
        finalSlug: randomSlug(),
        originalName: name,
        storedName: saved.storedName,
        mimeType: saved.mime,
        category: saved.category,
        sizeBytes: BigInt(saved.sizeBytes),
        sha256: saved.sha256,
        uploaderIp: ip,
        deleteKeyHash: hashKey(deleteKey),
        expiresAt: computeExpiresAt(expiry),
      },
    });
  });
  return { file, deleteKey };
}

export function isDeleteKey(file: FileItem, key: string): boolean {
  if (!file.deleteKeyHash || !key) return false;
  return timingSafeEqual(Buffer.from(file.deleteKeyHash), Buffer.from(hashKey(key)));
}
