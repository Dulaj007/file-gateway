import { writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { getStoredFilePath } from "@/lib/storage";
import type { Prisma } from "@/generated/prisma/client";

export const site = { protocol: "https", host: "main.test" };

export async function configure(data: Prisma.SettingUpdateInput = {}) {
  await getSettings();
  return db.setting.update({
    where: { id: 1 },
    data: {
      mainDomain: "main.test",
      article1Domain: "one.test",
      article2Domain: "two.test",
      middleDomain: "",
      displayDomain: null,
      timerStartSeconds: 0,
      timerArticleSeconds: 0,
      timerFinalSeconds: 0,
      articleHops: 2,
      bandwidthLimitKBps: 0,
      ...data,
    },
  });
}

export async function addArticles() {
  await db.articlePage.deleteMany();
  for (const siteKey of ["article1", "article2"]) {
    await db.articlePage.create({
      data: { siteKey, slug: `${siteKey}-post`, title: "T", body: "B" },
    });
  }
}

export async function addFile(data: Partial<Prisma.FileItemCreateInput> = {}, content = "content") {
  const id = randomUUID();
  const file = await db.fileItem.create({
    data: {
      publicSlug: `public-${id}`,
      finalSlug: `final-${id}`,
      originalName: "photo.png",
      storedName: `${id}.png`,
      mimeType: "image/png",
      category: "image",
      sizeBytes: BigInt(content.length),
      uploaderIp: "203.0.113.1",
      ...data,
    },
  });
  await writeFile(getStoredFilePath(file.storedName), content);
  return file;
}
