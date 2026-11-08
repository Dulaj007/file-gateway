import "./env";
import { db } from "@/lib/db";
import { hashPassword, MIN_PASSWORD_LENGTH } from "@/lib/password";
import { getSettings } from "@/lib/settings";

// First-boot bootstrap: ensures the single Setting row exists (same
// auto-create getSettings() would do lazily on the app's first request) and
// creates the single admin account from ADMIN_USERNAME/ADMIN_PASSWORD if no
// admin exists yet. Idempotent: safe to re-run, a no-op once both exist.
async function main() {
  const settings = await getSettings();
  console.log(`Settings row ready (adminSecretPath="${settings.adminSecretPath}").`);

  // First of all, because the password may be removed from the file afterwards.
  const existing = await db.adminUser.findFirst();
  if (existing) {
    console.log(`Admin user already exists ("${existing.username}") — skipping.`);
    return;
  }

  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !password) {
    throw new Error("ADMIN_USERNAME and ADMIN_PASSWORD must be set (see .env.example).");
  }

  if (password.length < MIN_PASSWORD_LENGTH || password === "change-me-strong") {
    throw new Error(
      `ADMIN_PASSWORD must be your own, with at least ${MIN_PASSWORD_LENGTH} characters.`
    );
  }

  const passwordHash = await hashPassword(password);
  const admin = await db.adminUser.create({ data: { username, passwordHash } });
  console.log(`Created admin user "${admin.username}".`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
