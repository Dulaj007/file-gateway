import cron from "node-cron";
import { runCleanup } from "@/lib/cleanup";

// `next dev` can call register() again without a new process.
const state = globalThis as unknown as { jobsStarted?: boolean };

async function cleanup() {
  try {
    console.log("[cleanup]", await runCleanup());
  } catch (error) {
    console.error("[cleanup] failed:", error);
  }
}

export function startJobs() {
  if (state.jobsStarted) return;
  state.jobsStarted = true;
  cron.schedule("*/15 * * * *", cleanup);
  // Right after a restart there may be a backlog, so do not wait for the first tick.
  void cleanup();
}
