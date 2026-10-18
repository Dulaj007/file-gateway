import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext {
    workDir: string;
  }
}

// Runs the real migrations once on an empty database. Every test file gets its
// own copy of the result (see setup.ts), so files can run at the same time.
export default function setup(project: TestProject) {
  const workDir = mkdtempSync(path.join(tmpdir(), "file-gateway-test-"));
  const database = path.join(workDir, "template.db").replaceAll("\\", "/");
  execFileSync(
    process.execPath,
    [path.resolve("node_modules/prisma/build/index.js"), "migrate", "deploy"],
    { env: { ...process.env, DATABASE_URL: `file:${database}` }, stdio: "pipe" }
  );
  project.provide("workDir", workDir);
  return () => rmSync(workDir, { recursive: true, force: true, maxRetries: 5 });
}
