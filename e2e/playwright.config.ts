import { defineConfig, devices } from "@playwright/test";

const FRONTEND_URL = "http://localhost:5173";
const BACKEND_URL = "http://localhost:3000";

export default defineConfig({
  testDir: "./tests",
  // Fail the CI run if a test.only is left in by accident.
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "html",
  use: {
    baseURL: FRONTEND_URL,
    // Keep a trace of the first retry/failure for `npx playwright show-report`.
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // Start the backend and frontend against the local Supabase stack before the tests run.
  // reuseExistingServer is off so tests never attach to a dev server pointed at the hosted database.
  webServer: [
    {
      // backend/.env.test holds the local Supabase settings; --env-file sets them before
      // dotenv runs, so they win over backend/.env.
      command: "npx tsx --env-file=.env.test src/index.ts",
      cwd: "../backend",
      url: `${BACKEND_URL}/docs`,
      reuseExistingServer: false,
    },
    {
      command: "npm run dev -- --port 5173 --strictPort",
      cwd: "../frontend",
      url: FRONTEND_URL,
      reuseExistingServer: false,
      // Vite gives existing environment variables priority over frontend/.env.
      env: { VITE_API_URL: BACKEND_URL },
    },
  ],
});
