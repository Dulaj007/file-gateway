import { NextResponse } from "next/server";
import { logAudit } from "@/lib/audit";
import { getClientIp } from "@/lib/ipusage";
import { checkRateLimit, createRateLimiter } from "@/lib/ratelimit";
import { getSettings } from "@/lib/settings";
import { UploadRejected } from "@/lib/storage";
import { admitUpload, receiveUpload, recordUpload, removeSaved } from "@/lib/upload";
import { buildDisplayLink, siteFromHeaders } from "@/lib/url";

// Against scripts that retry without a pause, but generous enough for someone who
// drops a whole folder of photos. How much a person may upload per day is a
// separate matter and set in the dashboard.
const rateLimiter = createRateLimiter({ points: 60, duration: 60, blockDuration: 60 });

export async function POST(request: Request) {
  const ip = getClientIp(request);
  let release: (() => void) | undefined;

  try {
    if (!(await checkRateLimit(rateLimiter, ip))) {
      throw new UploadRejected(429, "Too many uploads at once. Try again in a minute.");
    }
    const contentType = request.headers.get("content-type") ?? "";
    if (!request.body || !contentType.startsWith("multipart/form-data")) {
      throw new UploadRejected(415, "Send the file as multipart/form-data.");
    }

    const settings = await getSettings();
    release = await admitUpload(settings, ip, Number(request.headers.get("content-length") ?? 0));
    const received = await receiveUpload(request.body, contentType, settings);

    try {
      // A field that people cannot see (see upload-form.tsx). Only a script that
      // fills in everything it finds sends a value.
      if (received.fields.get("website")) throw new UploadRejected(400, "Upload failed.");

      const { file, deleteKey } = await recordUpload(settings, ip, received);
      await logAudit("upload", file.originalName, ip);
      return NextResponse.json({
        slug: file.publicSlug,
        name: file.originalName,
        sizeBytes: Number(file.sizeBytes),
        displayLink: buildDisplayLink(siteFromHeaders(request.headers), settings, file.publicSlug),
        expiresAt: file.expiresAt,
        deleteKey,
      });
    } catch (error) {
      await removeSaved(received.saved);
      throw error;
    }
  } catch (error) {
    if (error instanceof UploadRejected) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[upload] failed:", error);
    return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 500 });
  } finally {
    release?.();
  }
}
