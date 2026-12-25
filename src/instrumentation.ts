// Runs once when the server starts. The scheduled jobs need Node.js, and the
// condition has to look exactly like this: it lets the bundler drop the import
// from the build for the other runtime.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { checkEnvironment } = await import("./lib/env");
    checkEnvironment();
    const { startJobs } = await import("./jobs");
    startJobs();
  }
}
