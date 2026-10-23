import { readdir } from "node:fs/promises";
import { beforeEach, describe, expect, it } from "vitest";
import { DELETE } from "@/app/api/upload/[slug]/route";
import { POST } from "@/app/api/upload/route";
import { configure, addFile } from "../../tests/fixtures";
import { db } from "./db";
import { resolveUploadDir } from "./storage";
import { admitUpload } from "./upload";

const PNG = "89504e470d0a1a0a0000000d49484452";
const ZIP = "504b0304000000000000000000000000";
let lastIp = 0;
const newIp = () => `203.0.113.${++lastIp}`;

function file(size: number, name = "photo.png", signature = PNG) {
  const content = Buffer.concat([Buffer.from(signature, "hex"), Buffer.alloc(size - 16, 7)]);
  return new File([content], name);
}

async function send(
  upload: File | null,
  { ip = newIp(), fields = {} }: { ip?: string; fields?: Record<string, string> } = {}
) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.append(key, value);
  if (upload) form.append("file", upload);
  const draft = new Request("http://main.test/api/upload", { method: "POST", body: form });
  const body = await draft.arrayBuffer();
  const headers = {
    "content-type": draft.headers.get("content-type")!,
    "content-length": String(body.byteLength),
    "x-forwarded-for": ip,
    host: "main.test",
  };
  const response = await POST(new Request(draft.url, { method: "POST", body, headers }));
  return { status: response.status, json: await response.json() };
}

const onDisk = async () => (await readdir(resolveUploadDir())).length;

beforeEach(async () => {
  await db.fileItem.deleteMany();
  await configure({ defaultExpiry: "7d", ipDailyMaxUploads: 20, ipDailyMaxBytes: 1_000_000n });
});

describe("an upload", () => {
  it("is stored with its real name and answered with a link and a key", async () => {
    const { status, json } = await send(file(5000, "පින්තූරය – é.png"));
    expect(status).toBe(200);
    expect(json).toMatchObject({ name: "පින්තූරය – é.png", sizeBytes: 5000 });
    expect(json.displayLink).toBe(`http://main.test/d/${json.slug}`);
    expect(json.deleteKey).toHaveLength(32);
  });

  it("may expire earlier than the setting, not later", async () => {
    const days = async (expiry: string) => {
      const { json } = await send(file(100), { fields: { expiry } });
      return json.expiresAt && Math.round((Date.parse(json.expiresAt) - Date.now()) / 86_400_000);
    };
    expect(await days("1d")).toBe(1);
    expect(await days("never")).toBe(7);
    expect(await days("__proto__")).toBe(7);
  });

  it("is refused without leaving anything on the disk", async () => {
    const before = await onDisk();
    const text = new File(["only text, no picture"], "photo.png");
    await configure({ imageMaxBytes: 1000n });
    const refused = [
      [await send(text), 415],
      [await send(null), 400],
      [await send(file(5000)), 413],
      [await send(file(500), { fields: { website: "http://spam.test" } }), 400],
    ] as const;
    for (const [{ status, json }, expected] of refused) {
      expect(status).toBe(expected);
      expect(json.error).toBeTruthy();
    }
    expect(await onDisk()).toBe(before);
    await configure({ imageMaxBytes: 10_485_760n });
  });

  it("answers a body that is no form", async () => {
    const headers = { "content-type": "application/json", "x-forwarded-for": newIp() };
    const request = new Request("http://x/", { method: "POST", body: "{}", headers });
    expect((await POST(request)).status).toBe(415);
  });

  it("that breaks off leaves nothing behind", async () => {
    const before = await onDisk();
    const head = `--b\r\nContent-Disposition: form-data; name="file"; filename="a.png"\r\n\r\n`;
    const body = new ReadableStream({
      async start(controller) {
        controller.enqueue(Buffer.from(head));
        controller.enqueue(Buffer.concat([Buffer.from(PNG, "hex"), Buffer.alloc(200_000)]));
        await new Promise((resolve) => setTimeout(resolve, 50));
        controller.error(new Error("connection lost"));
      },
    });
    const headers = {
      "content-type": "multipart/form-data; boundary=b",
      "x-forwarded-for": newIp(),
    };
    const init = { method: "POST", body, headers, duplex: "half" } as RequestInit;
    expect((await POST(new Request("http://x/", init))).status).toBe(400);
    expect(await onDisk()).toBe(before);
  });
});

describe("the limits", () => {
  it("hold for uploads at the same time", async () => {
    const ip = newIp();
    const results = await Promise.all(
      [1, 2, 3, 4, 5, 6].map(() => send(file(300_000, "a.zip", ZIP), { ip }))
    );
    expect(results.filter(({ status }) => status === 200)).toHaveLength(3);
    expect(results.filter(({ status }) => status === 429)).toHaveLength(3);
  });

  it("count uploads that are still running and forget them afterwards", async () => {
    const settings = await configure({ ipDailyMaxUploads: 1 });
    const ip = newIp();
    const release = await admitUpload(settings, ip, 1000);
    await expect(admitUpload(settings, ip, 1000)).rejects.toMatchObject({ status: 429 });
    release();
    (await admitUpload(settings, ip, 1000))();
  });

  it("refuse a file that is too large or no longer fits before it is sent", async () => {
    const settings = await configure({ storageCapBytes: 1_000_000n });
    await expect(admitUpload(settings, newIp(), 600_000_000)).rejects.toMatchObject({
      status: 413,
    });
    await addFile({ sizeBytes: 900_000n });
    await expect(admitUpload(settings, newIp(), 300_000)).rejects.toMatchObject({ status: 507 });
    await configure({ storageCapBytes: 32_212_254_720n });
  });
});

describe("the uploader", () => {
  it("can delete the file with the key, and nobody else can", async () => {
    const { json } = await send(file(500));
    const remove = (key: string) => {
      const headers = { "x-delete-key": key, "x-forwarded-for": newIp() };
      const request = new Request("http://x/", { method: "DELETE", headers });
      return DELETE(request, { params: Promise.resolve({ slug: json.slug }) });
    };
    const before = await onDisk();
    expect((await remove("")).status).toBe(404);
    expect((await remove(json.deleteKey.replace(/.$/, "!"))).status).toBe(404);
    expect((await remove(json.deleteKey)).status).toBe(200);
    expect(await onDisk()).toBe(before - 1);
    expect(await db.fileItem.findUnique({ where: { publicSlug: json.slug } })).toBeNull();
  });
});
