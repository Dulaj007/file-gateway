import { config } from "dotenv";

// Import this first in every script. Next.js reads these files on its own, a
// script started with `tsx` does not. A variable that is already set (systemd,
// Docker) always wins.
config({ path: [".env.local", ".env"], quiet: true });
