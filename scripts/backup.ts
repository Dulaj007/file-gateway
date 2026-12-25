import "./env";
import path from "node:path";
import { runBackup } from "@/lib/backup";
import { db } from "@/lib/db";

// npm run backup -- /mnt/backup/file-gateway
async function main() {
  const folder = path.resolve(process.argv[2] ?? process.env.BACKUP_DIR ?? "./backups");
  const keep = Number(process.env.BACKUP_KEEP ?? 14);
  if (!Number.isInteger(keep) || keep < 1) throw new Error("BACKUP_KEEP must be 1 or more.");

  const { database, copied, removed, missing } = await runBackup(folder, { keep });
  console.log(`Saved ${database}. Uploads: ${copied} new, ${removed} removed.`);
  if (missing.length > 0) console.warn("In the database but not on disk:", missing.join(", "));
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
