import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getDiskFreeBytes } from "@/lib/storage";

// Not just "the process answers": without its database or its upload folder the
// site is down as well.
export async function GET() {
  const works = (check: Promise<unknown>, name: string) =>
    check.then(
      () => true,
      (error) => {
        console.error(`[health] ${name}:`, error);
        return false;
      }
    );
  const [database, storage] = await Promise.all([
    works(db.setting.count(), "database"),
    works(getDiskFreeBytes(), "storage"),
  ]);
  const ok = database && storage;
  return NextResponse.json(
    { status: ok ? "ok" : "error", database, storage },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } }
  );
}
