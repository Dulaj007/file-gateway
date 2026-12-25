import { rm, writeFile } from "node:fs/promises";
import { expect, it } from "vitest";
import { GET as domain } from "@/app/api/domain/route";
import { GET as health } from "@/app/api/health/route";
import { configure } from "../../tests/fixtures";
import { resolveUploadDir } from "./storage";

it("allows certificates for the configured domains only", async () => {
  await configure({ displayDomain: "go.test" });
  const ask = async (name: string) =>
    (await domain(new Request(`http://app/api/domain?domain=${name}`))).status;
  for (const name of ["main.test", "one.test", "two.test", "go.test", "MAIN.test"]) {
    expect(await ask(name), name).toBe(200);
  }
  for (const name of ["other.test", "x.main.test", ""]) expect(await ask(name), name).toBe(404);
});

it("reports a folder that cannot be used", async () => {
  expect((await health()).status).toBe(200);
  await rm(resolveUploadDir(), { recursive: true });
  await writeFile(resolveUploadDir(), "a file is in the way");
  const response = await health();
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ status: "error", database: true, storage: false });
  await rm(resolveUploadDir());
});
