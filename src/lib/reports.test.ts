import { beforeEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/report/route";
import { addFile } from "../../tests/fixtures";
import { db } from "./db";
import { findReportedFile, resolveReports } from "./reports";

const text = "This is a picture of my house.";
let lastIp = 0;

async function send(body: Record<string, unknown>, ip = `198.51.100.${++lastIp}`) {
  const response = await POST(
    new Request("http://main.test/api/report", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": ip },
      body: JSON.stringify({ reason: "private", details: text, contact: "", ...body }),
    })
  );
  return { status: response.status, json: await response.json() };
}

beforeEach(async () => {
  await db.report.deleteMany();
  await db.fileItem.deleteMany();
});

describe("finding the reported file", () => {
  it("reads every form of the link, and the number of the ticket", async () => {
    const file = await addFile({ publicSlug: "boUx5bQ_a-7KmZ0pR3tY9w" });
    for (const input of [
      "https://main.test/d/boUx5bQ_a-7KmZ0pR3tY9w",
      "https://go.test/boUx5bQ_a-7KmZ0pR3tY9w/",
      " main.test/d/boUx5bQ_a-7KmZ0pR3tY9w?from=chat ",
      "boUx5bQ_a-7KmZ0pR3tY9w",
      "boUx5b",
    ]) {
      expect((await findReportedFile(input))?.id, input).toBe(file.id);
    }
    expect(await findReportedFile("BOUX5B")).toBeNull();
    expect(await findReportedFile("https://main.test/")).toBeNull();
  });

  it("does not guess if two files have the same number", async () => {
    await addFile({ publicSlug: "sameNo_aaaaaaaaaaaaaaa" });
    await addFile({ publicSlug: "sameNo_bbbbbbbbbbbbbbb" });
    expect(await findReportedFile("sameNo")).toBeNull();
  });
});

describe("the form", () => {
  it("records a report with what is known about the file", async () => {
    const file = await addFile();
    expect((await send({ file: file.publicSlug, contact: "a@b.test" })).status).toBe(200);
    expect(await db.report.findMany()).toMatchObject([
      { fileId: file.id, fileName: "photo.png", details: text, contact: "a@b.test" },
    ]);
  });

  it("names the field that is wrong", async () => {
    const { publicSlug: file } = await addFile();
    expect((await send({ file: "" })).json.field).toBe("file");
    expect((await send({ file, reason: "" })).json.field).toBe("reason");
    expect((await send({ file, details: "bad" })).json.field).toBe("details");
    expect((await send({ file, contact: "nobody" })).json.field).toBe("contact");
    expect(await send({ file: "not-a-file-of-ours" })).toMatchObject({
      status: 404,
      json: { field: "file" },
    });
    expect(await db.report.count()).toBe(0);
  });

  it("does not repeat itself, stops floods and scripts", async () => {
    const { publicSlug: file } = await addFile();
    const ip = "198.51.100.200";
    await send({ file }, ip);
    await send({ file, details: "It is also my garden." }, ip);
    expect(await db.report.findMany()).toMatchObject([{ details: "It is also my garden." }]);

    expect((await send({ file, website: "x" })).status).toBe(400);
    expect((await send({ file, details: "x".repeat(20_000) })).status).toBe(400);
    for (let i = 0; i < 8; i++) await send({ file }, ip);
    expect((await send({ file }, ip)).status).toBe(429);
  });
});

it("a decision about a file settles every report on it", async () => {
  const [one, other] = [await addFile(), await addFile()];
  await send({ file: one.publicSlug });
  await send({ file: one.publicSlug, reason: "malware" });
  await send({ file: other.publicSlug });
  await resolveReports(one.id);
  const open = await db.report.findMany({ where: { resolvedAt: null } });
  expect(open.map((report) => report.fileId)).toEqual([other.id]);
});
