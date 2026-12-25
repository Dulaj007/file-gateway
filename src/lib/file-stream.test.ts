import { describe, expect, it } from "vitest";
import { addFile } from "../../tests/fixtures";
import { contentDisposition, streamFileResponse } from "./file-stream";
import { openTransfer } from "./transfers";

const CONTENT = "0123456789".repeat(100);
const get = (headers: Record<string, string> = {}) => new Request("http://x/", { headers });

async function fetchFile(
  headers: Record<string, string> = {},
  key: string = crypto.randomUUID(),
  content = CONTENT
) {
  const file = await addFile({ sha256: "abc" }, content);
  return streamFileResponse(get(headers), file, { transferKey: key, limitKBps: 0 });
}

describe("streamFileResponse", () => {
  it("sends the whole file with everything a browser needs to resume it", async () => {
    const response = await fetchFile();
    expect(response.status).toBe(200);
    expect(response.headers.get("etag")).toBe('"abc"');
    expect(response.headers.get("last-modified")).toBeTruthy();
    expect(response.headers.get("content-length")).toBe("1000");
    expect(await response.text()).toBe(CONTENT);
  });

  it("sends the rest of a file", async () => {
    const response = await fetchFile({ range: "bytes=990-", "if-range": '"abc"' });
    expect(response.status).toBe(206);
    expect(response.headers.get("content-range")).toBe("bytes 990-999/1000");
    expect(await response.text()).toBe("0123456789");
  });

  it("sends the whole file if the visitor has part of another version, or asks in a form it cannot serve", async () => {
    for (const headers of <Record<string, string>[]>[
      { range: "bytes=990-", "if-range": '"other"' },
      { range: "bytes=0-1,5-6" },
      { range: "lines=1-2" },
    ]) {
      const response = await fetchFile(headers);
      expect(response.status).toBe(200);
      await response.body?.cancel();
    }
  });

  it("refuses a range outside of the file", async () => {
    const response = await fetchFile({ range: "bytes=1000-" });
    expect(response.status).toBe(416);
    expect(response.headers.get("content-range")).toBe("bytes */1000");
  });

  it("allows four connections per download and frees them when a visitor leaves", async () => {
    const key = "one-download";
    // Too large to fit into the buffers, so the transfers really stay open.
    const large = "x".repeat(3_000_000);
    const open = await Promise.all([1, 2, 3, 4].map(() => fetchFile({}, key, large)));
    expect((await fetchFile({}, key)).status).toBe(429);
    await Promise.all(open.map((response) => response.body?.cancel()));
    await expect.poll(async () => (await fetchFile({}, key)).status).toBe(200);
  });
});

describe("contentDisposition", () => {
  it("keeps a name in any script and cannot be broken out of", () => {
    const header = contentDisposition('පින්තූරය "1".png');
    expect(header).toMatch(/^attachment; filename="[^"]*"; filename\*=UTF-8''[\w%.-]+$/);
    expect(decodeURIComponent(header.split("''")[1])).toBe('පින්තූරය "1".png');
  });
});

describe("openTransfer", () => {
  it("shares one speed limit between the pieces of a download", async () => {
    const [a, b] = [openTransfer("shared", 100)!, openTransfer("shared", 100)!];
    const start = Date.now();
    // 30 KB in total at 100 KB/s, no matter how they are divided.
    await Promise.all([a.wait(15 * 1024), b.wait(15 * 1024)]);
    expect(Date.now() - start).toBeGreaterThanOrEqual(280);
    a.close();
    b.close();
  });
});
