import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// The Prisma CLI does not read .env files on its own, unlike Next.js.
config({ path: [".env.local", ".env"], quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // `prisma generate` runs after every install, before anyone has written an
    // .env file. It needs no database, so a missing value must not stop it.
    url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
  },
});
