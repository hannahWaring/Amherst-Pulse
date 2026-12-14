import { test, expect } from "@playwright/test";

// page.goto("/") opens the frontend (baseURL in playwright.config.ts), which talks to the
// local backend and local Supabase. The database is reset before each `npm test` run.
