import type { Expiry } from "@/lib/expiry";
import type { UploadCategory } from "@/lib/filetype";

export type UploadLimits = Record<UploadCategory, number>;

export const CATEGORY_NAMES: Record<UploadCategory, string> = {
  image: "Pictures",
  video: "Videos",
  zip: "Zip archives",
};

export const EXPIRY_NAMES: Record<Expiry, string> = {
  "1d": "1 day",
  "7d": "7 days",
  "30d": "30 days",
  never: "No end",
};

// What the browser believes a file to be. Only used to say no before a large file
// is sent for nothing. The server looks at the content itself.
export function guessCategory(file: { type: string; name: string }): UploadCategory | null {
  if (file.type.startsWith("image/")) return file.type === "image/svg+xml" ? null : "image";
  if (file.type.startsWith("video/")) return "video";
  if (/zip/.test(file.type) || /\.zip$/i.test(file.name)) return "zip";
  if (/\.(mkv|avi|flv|mov)$/i.test(file.name)) return "video";
  if (/\.(heic|heif|avif)$/i.test(file.name)) return "image";
  return null;
}
