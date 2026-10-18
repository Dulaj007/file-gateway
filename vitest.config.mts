import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    globalSetup: "./tests/global-setup.ts",
    setupFiles: "./tests/setup.ts",
    env: {
      // The tests must not depend on anyone's .env.local.
      TOKEN_SECRET: "test-only-token-secret-not-for-real-use",
      SESSION_SECRET: "test-only-session-secret-not-for-real-use",
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
});
