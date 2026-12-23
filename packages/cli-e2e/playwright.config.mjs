import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  globalSetup: "./lib/setup.mjs",
  fullyParallel: true,
  workers: 3,
  // Each test installs and builds an app.
  timeout: 10 * 60_000,
  use: { viewport: { width: 860, height: 520 }, deviceScaleFactor: 2 },
  projects: [
    { name: "apps", testMatch: "apps.spec.mjs" },
    { name: "compare", testMatch: "compare.spec.mjs", dependencies: ["apps"] },
  ],
});
