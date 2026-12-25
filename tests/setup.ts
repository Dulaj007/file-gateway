import { copyFileSync, mkdirSync } from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { afterAll, inject } from "vitest";

const own = path.join(inject("workDir"), randomUUID());
mkdirSync(path.join(own, "uploads"), { recursive: true });
copyFileSync(path.join(inject("workDir"), "template.db"), path.join(own, "test.db"));
process.env.DATABASE_URL = `file:${path.join(own, "test.db").replaceAll("\\", "/")}`;
process.env.UPLOAD_DIR = path.join(own, "uploads");

afterAll(async () => {
  // Windows cannot delete a database that is still open.
  const open = (globalThis as { db?: { $disconnect(): Promise<void> } }).db;
  await open?.$disconnect();
});
