const MAX_LENGTH = 180;

// Other spellings of the extension that a detected type may already have.
const SAME: Record<string, string[]> = {
  jpg: ["jpeg", "jpe", "jfif"],
  tif: ["tiff"],
  mov: ["qt"],
  mpg: ["mpeg", "m1v", "m2v"],
  mp4: ["m4v"],
  heic: ["heif"],
};

// The name comes from the uploader and is shown to every visitor. Paths and
// control characters are removed, and so are the marks that reverse the reading
// direction: with one of them "gpj.exe" reads as "exe.jpg". The joiners that
// Sinhala, Tamil and many other scripts need are left alone.
export function cleanFileName(raw: string, detectedExt: string): string {
  const name = (raw.split(/[\\/]/).pop() ?? "")
    .normalize("NFC")
    .replace(/[\p{Cc}\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, "")
    .replace(/\s+/g, " ")
    .trim();

  const dot = name.lastIndexOf(".");
  const stem = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot + 1) : "";
  const fits =
    ext.toLowerCase() === detectedExt || SAME[detectedExt]?.includes(ext.toLowerCase()) || false;

  // An extension that does not belong to the content stays visible, but the real
  // one is added behind it.
  const end = fits ? `.${ext}` : `${ext ? `.${ext.slice(0, 20)}` : ""}.${detectedExt}`;
  const start = [...(stem || "file")].slice(0, MAX_LENGTH - end.length).join("");
  return `${start}${end}`;
}
