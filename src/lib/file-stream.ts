import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { pipeline, Readable, Transform } from "node:stream";
import { NextResponse } from "next/server";
import { parseRange } from "@/lib/range";
import { getStoredFilePath } from "@/lib/storage";
import { openTransfer } from "@/lib/transfers";
import type { FileItem } from "@/generated/prisma/client";

// The name is chosen by the uploader and may contain anything: an ASCII version
// for old clients, and the real one encoded as RFC 5987 asks.
export function contentDisposition(originalName: string): string {
  const fallback = originalName.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "'");
  const encoded = encodeURIComponent(originalName).replace(/['()*]/g, (c) => {
    return `%${c.charCodeAt(0).toString(16).toUpperCase()}`;
  });
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}

type Options = {
  /** Transfers with the same key share the speed limit. */
  transferKey: string;
  limitKBps: number;
};

// Streams a file from disk. The caller has already decided that the request is
// allowed; whether by a download token or by an admin session does not matter here.
export async function streamFileResponse(
  request: Request,
  file: FileItem,
  { transferKey, limitKBps }: Options
): Promise<NextResponse> {
  const filePath = getStoredFilePath(file.storedName);
  const stats = await stat(filePath).catch(() => null);
  if (!stats) return NextResponse.json({ error: "File not found." }, { status: 404 });

  const size = stats.size;
  // Browsers only resume a download if they can tell that the file is the same.
  const etag = `"${file.sha256 ?? file.id}"`;
  const headers = new Headers({
    "Content-Type": file.mimeType,
    "Content-Disposition": contentDisposition(file.originalName),
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, no-store",
    ETag: etag,
    "Last-Modified": stats.mtime.toUTCString(),
    "X-Content-Type-Options": "nosniff",
  });

  // A header that is not one plain range is ignored, as the standard asks. So is
  // a range for another version of the file (If-Range).
  const rangeHeader = request.headers.get("range")?.trim() ?? "";
  const ifRange = request.headers.get("if-range");
  const wantsRange =
    /^bytes=(\d+-\d*|-\d+)$/.test(rangeHeader) &&
    (!ifRange || ifRange === etag || ifRange === headers.get("Last-Modified"));
  const range = wantsRange ? parseRange(rangeHeader, size) : null;

  if (wantsRange && !range) {
    headers.set("Content-Range", `bytes */${size}`);
    return new NextResponse(null, { status: 416, headers });
  }

  const start = range?.start ?? 0;
  const end = range?.end ?? size - 1;
  headers.set("Content-Length", String(end - start + 1));
  if (range) headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  const status = range ? 206 : 200;

  if (request.method === "HEAD") return new NextResponse(null, { status, headers });

  const transfer = openTransfer(transferKey, limitKBps);
  if (!transfer) {
    return NextResponse.json(
      { error: "Too many connections for this download." },
      { status: 429, headers: { "Retry-After": "5" } }
    );
  }

  const paced = new Transform({
    transform(chunk: Buffer, _encoding, done) {
      transfer.wait(chunk.length).then(() => done(null, chunk), done);
    },
  });
  // Unlike .pipe(), pipeline() also closes the file when the visitor goes away
  // in the middle of a download.
  pipeline(createReadStream(filePath, { start, end }), paced, () => transfer.close());
  return new NextResponse(Readable.toWeb(paced) as ReadableStream, { status, headers });
}
