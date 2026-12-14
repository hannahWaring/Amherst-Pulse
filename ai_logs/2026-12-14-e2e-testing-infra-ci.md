# E2E testing infra + CI

## Main takeaways

* Claude made it a lot faster to setup the initial boilerplate for playwright, and creating scripts to make running the tests I will write easier.

## Resource Usage

Tool and Model(s) Used: Claude Code + Claude Opus 5.5 (claude-opus-5-5)
Tokens Used & Dollar Equivalent (if using a free tier, specify how much of your allocation was used): Not available to Claude in-session — fill in from `/cost` or the Claude usage page.

## Chat Log

**User:**
how long would it take to setup playwright testing and write two end to end tests

**Assistant:**
_(Read `frontend/package.json`, the `frontend/src` tree and `.github/workflows/ci.yml`.)_

**Rough estimate: about half a day, likely 2–4 hours total.** Most of it is writing the two tests and making them run reliably, not installing Playwright.

| Part | Who | Time |
|---|---|---|
| Install `@playwright/test` and browsers, add `playwright.config`, npm scripts and `.gitignore` entries | Me | ~15–30 min |
| Set up the config to start the backend and the Vite frontend before tests run | Me | ~15–30 min |
| Optional: add an E2E job to CI (`.github/workflows/ci.yml`) that starts local Supabase, the backend and the frontend | Me | ~30–60 min, mostly fixing failed CI runs |
| Write the two tests | **You** | ~1–3 hrs |

**I can't write the two tests.** The course rules in AGENTS.md say no AI for writing tests. I can do all the setup and wiring, and fix imports or create empty spec files, but the test cases have to come from you.

**What could slow you down:**
- **Login:** most flows need a signed-in user. Each test needs a seeded account, so the local Supabase (Docker) has to be running.
- **Google Maps:** `map_gg_api.jsx` loads the real Maps API. Tests that touch the map need an API key, or the map has to be stubbed. Maps tests also tend to be slow and to fail at random.
- **Real backend or faked API responses:** running against the real backend is more realistic but slower. Faking the API inside the browser is faster and steadier, but then the backend isn't tested.

**Choices you'd need to make before I start:**
1. Where the tests live: `frontend/e2e/` or a top-level `e2e/` folder.
2. Real local backend and Supabase, or faked API responses.
3. Which browsers: Chromium only, or all three.
4. Whether to run them in CI now or only locally for now.

Once you've decided those, I can do the setup in one go.

---

**User:**
give an overview of how i would write end-to-end tests

**Assistant:**
# How to write end-to-end tests with Playwright

An end-to-end (E2E) test drives a real browser through your app the way a user would. It clicks, types and navigates, then checks what appears on screen. Unit tests check single functions. E2E tests check that the frontend, backend and database work together.

## 1. What a test looks like

Every Playwright test follows the same steps:

1. **Arrange:** get the app into a known state. For example, create or log in as a test user.
2. **Act:** do something as a user would: go to a page, fill in a form, click a button.
3. **Assert:** check what the user should now see.

The general syntax, using a made-up example rather than your app:

```ts
import { test, expect } from '@playwright/test';

test('description of the user behavior', async ({ page }) => {
  await page.goto('/some-page');
  await page.getByLabel('Field name').fill('value');
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByText('Expected result')).toBeVisible();
});
```

## 2. Choosing what to test

E2E tests are slow, so save them for the most important user journeys, not edge cases. Ask yourself: "If this broke, would a user notice right away?" In Amherst-Pulse, likely candidates are signing up or logging in, and creating something and seeing it appear. Leave validation details and error branches to backend unit and integration tests.

## 3. Finding elements on the page

Find elements the way a user perceives them, not by CSS classes:

- `getByRole('button', { name: 'Save' })` is the best option, and it also catches some accessibility problems
- `getByLabel(...)` and `getByPlaceholder(...)` for form inputs
- `getByText(...)` for visible content
- `getByTestId(...)` as a fallback. It needs a `data-testid` attribute added to the component.

Avoid selectors like `.css-1x2y3z > div:nth-child(2)`. MUI and Tailwind class names change, and tests that depend on them break.

## 4. Assertions and waiting

Use `await expect(locator)...` assertions such as `toBeVisible()`, `toHaveText()`, `toHaveURL()` and `toHaveCount()`. They retry automatically until a timeout, so you almost never need manual sleeps. If you find yourself adding `waitForTimeout`, there's usually a better locator or assertion to wait on instead.

## 5. Test data and isolation

Each test should be able to run on its own, in any order:

- **Use unique data:** for example, add a timestamp to usernames so tests don't collide.
- **Reset state:** your integration tests already reset the local Supabase. E2E tests can rely on the same thing, or seed data through the API before each test.
- **Log in once:** a setup file signs in and saves the browser storage, and later tests reuse it. Playwright calls this "storage state". It keeps you from repeating the login UI in every test.

## 6. Third-party services

Google Maps is outside your control. You have two options:

- Let it load (needs an API key) and assert only on your own UI around the map.
- Intercept its network requests with `page.route(...)` and return a stub response.

You can intercept your own backend the same way if you want frontend-only tests. That's the "real backend vs. faked API" decision from my last message.

## 7. Workflow while writing tests

- `npx playwright codegen http://localhost:5173` records your clicks and turns them into code. It's a good way to discover locators. Tidy up the output before you keep it.
- `npx playwright test --ui` gives you a watch mode where you can step through each action.
- `npx playwright show-report` opens the report from the last run, with traces, screenshots and the DOM at each step.

## 8. Signs of a good E2E test

- It describes user behavior ("user can create a pin"), not implementation details.
- It ends with a clear assertion on visible outcomes.
- It doesn't depend on other tests or on leftover data.
- It passes consistently. If it fails at random, fix the waiting or the data setup; don't add retries.

When you've picked your two journeys and made the setup decisions from my last message, I can do the Playwright installation and configuration. You'd then write the test files.

---

**User:**
if this project requires end to end testing, is playwright the best wya to do this?

**Assistant:**
Playwright is a strong choice for this project, but it isn't the only reasonable one. Picking the test library is your decision under the course rules, so here are the trade-offs.

## The main options

| | **Playwright** | **Cypress** | **Selenium / WebDriver** |
|---|---|---|---|
| Language | TypeScript/JS (also Python, Java, .NET) | JS/TS | Many languages |
| Browsers | Chromium, Firefox, WebKit (Safari) | Chromium-family, Firefox; WebKit is experimental | All, through drivers |
| Speed and reliability | Fast; waits for elements and retries assertions automatically | Good; auto-waits too | Slower; you write more of the waiting yourself |
| Multiple tabs, logins or origins | Supported directly | Limited; a different origin needs `cy.origin` | Supported |
| Debugging | Trace viewer, UI mode, codegen | Excellent interactive runner with time-travel | Basic |
| CI setup | One command installs the browsers; works well in GitHub Actions | Easy; has a paid dashboard service | More setup |
| Learning curve | Moderate; uses ordinary `async/await` | Gentle at first, but its command-chaining model is unusual | Steeper |

## How each fits Amherst-Pulse

**Arguments for Playwright:**
- Your stack is already TypeScript. Test files can share types with the backend.
- It works with any frontend, so it doesn't care about Vite, React or MUI.
- Logging in once and reusing the saved session in every test is simple.
- Intercepting network requests (for stubbing Google Maps or your API) is built in and easy to use.
- It's free and open source, with no paid tier pushed at you.

**Arguments for Cypress:**
- Many people find its interactive runner more pleasant while writing tests.
- There are lots of beginner tutorials, and many course projects use it.
- If you or a teammate already know it, that could outweigh everything else.

**Selenium:** hard to justify for a new JS/TS project at this size. It's mostly used in older codebases or by teams that need a language Playwright doesn't support.

**Something other than full E2E:** if the course only requires testing "the frontend", Vitest with React Testing Library tests components without a real browser or backend. That's faster, but it isn't end-to-end. Check what the assignment actually asks for.

## Bottom line

For a TypeScript + React + Supabase project starting from scratch, **Playwright is the most common pick today and fits well**. Cypress is a close second and a fine choice if your team prefers it. The choice that matters less than which tool you pick is whether the tests run against the real local backend or faked API responses. That decision drives most of the setup work.

Once you've decided, tell me which tool and I can do the setup.

---

**User:**
what would be a sample test here? how many lines of code do i need?

**Assistant:**
_(Counted lines in `frontend/src/pages` and `components`, and looked at the login form in `pages/Welcomepage.jsx`.)_

I can't write a sample test for this project, because the course rules say no AI-written test code. What I can do is describe one in plain steps from your actual UI, and estimate the size. You'd turn the steps into code yourself.

## A sample test, described in steps

From `pages/Welcomepage.jsx`, the login flow has a "Get Started" button that opens a login panel. The panel has a username field (placeholder "Enter your username"), a password field ("Enter your password") and a submit button.

**Test: "a registered user can log in"**
1. **Arrange:** make sure a test user exists. You could seed one in the local Supabase, or sign one up through your backend's auth endpoint before the test.
2. **Act:**
   - Go to the app's root URL.
   - Click the "Get Started" button.
   - Fill the field with placeholder "Enter your username".
   - Fill the field with placeholder "Enter your password".
   - Click the submit button.
3. **Assert:** check something that only a logged-in user sees. That could be the Navbar or Sidebar, a page heading on the default page, or the URL changing.

**A second test** could follow a "create something" journey through `components/pins/CreatePin.jsx` or `components/collections/CreateCollection.jsx`: log in, open the create form, fill it out, submit, and check the new item appears in My Pins or the collections list. Pins are tied to the Google Maps component, so a collection may be the easier one to test.

## How many lines of code

| File | Who writes it | Lines (approx.) |
|---|---|---|
| `playwright.config.ts` (base URL, browsers, starting the dev servers) | Me | 20–40 |
| Login-once setup that saves the session (optional but useful) | You | 15–25 |
| Test 1: login | You | **10–20** |
| Test 2: create a collection or pin | You | **15–30** |
| Helpers for seeding test users (optional) | You | 10–30 |

The two tests themselves come to about **25–50 lines combined**. Each Playwright action is usually one line, and you'd have roughly 5–10 actions plus 1–3 assertions per test.

The code is short. Most of your time will go into getting test users and data set up reliably and choosing locators that don't break. Some locators may be awkward. For example, if the submit button's text is generic, you might add an `aria-label` or a `data-testid` to the component. That's a frontend change I'm allowed to make if you want it.

---

**User:**
and this would run on the github actions?

**Assistant:**
_(Read `.github/workflows/ci.yml`.)_

Yes, they can run in GitHub Actions, and your existing workflow already does the hardest part. `.github/workflows/ci.yml` starts a local Supabase for the backend integration tests, and E2E tests need that same database and auth server.

## What would be added to CI

After the current steps, the workflow would need to:

1. **Install frontend dependencies:** `npm ci` in `frontend/`, plus caching for `frontend/package-lock.json`.
2. **Install Playwright browsers:** `npx playwright install --with-deps chromium`. That adds about 30–60 seconds, or less if the browsers are cached.
3. **Point the backend at the local Supabase:** the backend needs its environment variables set from the output of `supabase start`, the same way the integration tests get them.
4. **Start the backend and frontend:** Playwright's config can start both servers itself and wait for them before running tests, so CI doesn't need separate steps for this.
5. **Run the tests:** `npx playwright test`.
6. **Upload the report when tests fail:** save `playwright-report/` as a workflow artifact so you can download the traces and screenshots for failures.

It would add roughly 2–4 minutes to each CI run.

## Decisions for you

- **Same job or a separate job.** Adding to the existing `build` job reuses the Supabase that's already running and is simpler. A separate `e2e` job keeps the results apart and can run in parallel, but it has to start Supabase again.
- **When to run it.** The workflow currently runs on pushes to `main` and on PRs to `main`, `backend-dev` and `frontend-dev`. You could run E2E tests on all of those, or only on PRs to `main`.
- **The Google Maps key.** If any test loads the map, the API key has to be added as a GitHub Actions secret. Otherwise those tests have to stub the map.
- **Which browsers in CI.** Chromium only is fastest. Running all three browsers roughly triples the E2E time.

## Something to watch for

E2E tests are the ones most likely to pass on your machine and fail in CI. The usual causes are slower runners, timing assumptions in the test, and missing environment variables. Expect a few rounds of fixes to get the first run green. Playwright's saved traces make those failures much easier to diagnose.

When you've made those decisions, I can update `ci.yml` and add the Playwright config.

---

**User:**
do we need to update ci.yml. course rules make it hard to edit ci.yml?

**Assistant:**
No, you don't have to touch `ci.yml`. There are two ways around it.

**On the rules themselves:** going by what's in this repo, editing CI is allowed. AGENTS.md lists "setting up infrastructure, and other dev-ops tasks" as fine for AI, and it doesn't forbid changes to `ci.yml`. If your course or team has a separate rule I can't see, such as "don't change the required check", that would come from your instructor or your team's branch protection settings, not from this repo.

## Option 1: Run E2E tests locally only
CI doesn't have to run E2E tests at all. Check whether the assignment requires them in CI or just requires that they exist and pass. If you go this way, you run `npx playwright test` yourself with the backend and local Supabase up, and nothing in `.github/` changes.

## Option 2: Add a separate workflow file and leave `ci.yml` alone
GitHub runs every file in `.github/workflows/`, so a new `.github/workflows/e2e.yml` runs on its own:
- `ci.yml` stays as it is, including its job as the required check for "branches must be up to date" (the comment at its top explains this).
- `e2e.yml` would start its own local Supabase, the backend and the frontend, then run Playwright.
- It would show up as an extra check on PRs. You decide whether it blocks merging (add it as a required check) or is just informational.
- You could also trigger it only manually (`workflow_dispatch`, a "Run workflow" button in the Actions tab) or only on PRs to `main`.

The cost is that it duplicates the Supabase startup steps from `ci.yml`, so the two files could drift apart over time.

## Which fits better
- If the assignment only says "write E2E tests", Option 1 is the least work.
- If it says "tests must run in CI", or you want PRs checked automatically, Option 2 avoids touching `ci.yml`.

Check the assignment wording before choosing.

---

**User:**
okay you know what we can edit ci.yml

**Assistant:**
_(Asked four questions.)_
- Which E2E testing tool should I set up? → **Playwright**
- Where should the E2E tests and their config live? → **Top-level e2e/**
- Real local backend and Supabase, or faked API responses? → **Real local backend**
- In ci.yml, existing 'build' job or a new separate job? → **Existing build job**

_(Read `backend/.env.example`, `frontend/.env.example`, `backend/package.json`, the Jest config and setup, `backend/src/config`, and how the frontend reads `import.meta.env`. Then asked four more questions.)_
- Which browsers? → **Chromium only**
- How should E2E handle VITE_GOOGLE_MAPS_API_KEY in CI? → **"is the repo secret needed here?"**
- TypeScript or JavaScript for e2e/? → **TypeScript**
- Should the local npm script start Docker and the local Supabase and reset the database first? → **Yes, auto-start + reset**

_(Checked where the Maps key is used, then created `e2e/package.json`, installed `@playwright/test` and Chromium, wrote `e2e/playwright.config.ts`, added `e2e/tests/.gitkeep` and Playwright entries to `.gitignore`, and edited `.github/workflows/ci.yml`. Checked that the config loads (it refused the ports the user's dev servers were using, as intended) and that the backend starts with `.env.test` on a spare port.)_

Playwright is set up in a new top-level `e2e/` folder, and the E2E steps are added to the existing `build` job in `ci.yml`. I haven't run any E2E tests, locally or in CI, because there are none yet: that part is yours to write.

## Is the Google Maps secret needed?

**Only if a test creates a pin through the UI.** I checked the code:
- **Creating a pin** (`components/pins/CreatePin.jsx:158`) won't save without a place picked from the Google Places search. Without a key, the form shows "Set VITE_GOOGLE_MAPS_API_KEY…" instead of the search box.
- **The map** (`map_gg_api.jsx`, on `DefaultPage` and `CollectionPage`) shows an error instead of map tiles without a key, but the rest of each page still renders.
- **Login and collections** don't use the key.

So if your two tests are login and creating a collection, you don't need the secret, and I've left it out. If you later test creating a pin, we'd add a `GOOGLE_MAPS_API_KEY` repo secret and pass it through in `ci.yml`. The key would also have to allow `localhost`, and each run would use your real Google API quota.

## What I set up

- **`e2e/package.json`** has `@playwright/test` and these scripts:
  - `npm test`: first starts Docker and the local Supabase and resets the database (skipped in CI), then runs Playwright.
  - `npm run test:ui`: Playwright's interactive UI mode.
  - `npm run report`: opens the HTML report from the last run.
- **`e2e/playwright.config.ts`** runs Chromium only and starts both servers before the tests:
  - The backend runs with `backend/.env.test`, which points at the local Supabase.
  - The frontend runs on port 5173, with `VITE_API_URL` set to the local backend.
- **`e2e/tests/`** is empty (just a `.gitkeep`). Put your `*.spec.ts` files there.
- **`.gitignore`** now ignores Playwright's output folders.
- **`ci.yml`**, after the integration tests:
  - installs the frontend and e2e dependencies;
  - installs Chromium;
  - resets the local database;
  - runs `npm test` in `e2e/`;
  - uploads the HTML report as a CI artifact when tests fail.

## What I checked

- The backend starts and serves `/docs` with the `.env.test` settings. I ran it on a spare port so your running servers weren't touched.
- The config loads. It stopped with a "port already in use" error because your dev servers are running on 3000 and 5173, which is the intended behavior.

## Choices I made that you didn't specify

1. **`--pass-with-no-tests`:** CI stays green while `e2e/tests/` is empty. You can remove the flag once you have tests.
2. **Never reusing a running dev server:** if your dev servers are on 3000 or 5173, Playwright stops with an error instead of using them. This is because `frontend/.env` may point at the hosted database. **Stop your dev servers before running `npm test` in `e2e/`.**
3. **Resetting the database again in CI before E2E:** the integration tests leave data behind, so this gives the E2E tests a clean database.
4. **Uploading the report only on failure**, kept for 7 days.
5. **The backend runs with `tsx`, not the compiled `dist/`**, so it doesn't need a build step first.

`npx prettier --check` flags `ci.yml`, but it did that before my edit too, so I left it.

Nothing is committed. Your next step is to stop your dev servers, write your two tests in `e2e/tests/`, and run them with `cd e2e && npm test`. When you're ready, commit `e2e/` (without `node_modules`), `.gitignore` and `.github/workflows/ci.yml`.

---

**User:**
is the infrastructure fully set up, can you amke the file and populate it with the needed boilerplate and import the relevant packages

**Assistant:**
_(Created `e2e/tests/app.spec.ts`, removed `.gitkeep`, and ran `npx playwright test --list`.)_

I created the test file, `e2e/tests/app.spec.ts`. It imports `test` and `expect` from `@playwright/test`, has a short comment on what `page.goto("/")` connects to, and has no test cases, since those are yours to write. I also removed the old `.gitkeep`.

Playwright loads the file without errors. It reports "0 tests", as expected for now, and `npm test` still passes with an empty file because of `--pass-with-no-tests`.

**Is the setup complete?** Yes, apart from one gap. Tests will run locally with `cd e2e && npm test` (stop your dev servers on 3000 and 5173 first) and in CI. The gap is editor type-checking:

- **No `@types/node` or `tsconfig.json` in `e2e/`.** Playwright runs TypeScript fine without them, but your editor may underline `process.env` in `playwright.config.ts`. Fixing it means adding `@types/node` as a dev dependency plus a small `tsconfig.json`. That's a dependency you didn't name, so I haven't added it.

**Choices for you to confirm or change:**
1. **The file name `app.spec.ts`:** rename it freely, or split it into one file per test. Playwright picks up any `*.spec.ts` file in `e2e/tests/`.
2. **No empty `test()` blocks:** I didn't add any, because naming them would mean deciding what each test covers.

Should I add `@types/node` and a `tsconfig.json` to `e2e/` so the editor stops flagging `process.env`?

---

**User:**
can you create a script to just make the tests run from scratch. i.e. so i don't have to worry about manually closing the dev servers first

**Assistant:**
_(Asked: your dev servers use ports 3000 and 5173, which the E2E setup also uses; how should the script avoid clashing? → **Stop whatever is on the ports**.)_

_(Created `e2e/scripts/free-ports.sh`, added it to the `pretest` script, and tested a copy against a dummy server on a spare port.)_

I've added `e2e/scripts/free-ports.sh`, and running `npm test` in `e2e/` now runs it first. So one command does everything, even with your dev servers running:

```
cd e2e && npm test
```

Locally, that command now:
1. Stops whatever is listening on ports 3000 and 5173. It asks politely first, waits up to 10 seconds, then force-stops anything still running.
2. Starts Docker if needed, then the local Supabase.
3. Resets the local database.
4. Starts a fresh backend and frontend pointed at the local Supabase, and runs the tests.

In CI the port-freeing step is skipped, the same as the Supabase start and reset.

**What I checked:** I tested a copy of the script on a dummy server on a spare port. It stopped the server, and running it again with nothing on the port also worked. I didn't run the real `npm test`, because that would stop your dev servers and wipe your local database. Run it yourself when you're ready.

**Choices I made:**
- **Location:** the script is at `e2e/scripts/free-ports.sh`, called from the `pretest` script in `e2e/package.json`.
- **Ports:** it only frees 3000 and 5173. If you change the ports in `playwright.config.ts`, update the `PORTS` line in the script too.

**One caveat with `npm run dev`:** for the backend, the script stops the server process, but the `tsx watch` wrapper in that terminal stays alive. If you save a backend file while tests are running, it will restart the dev server on port 3000 and the run will fail. Afterwards, restart your dev servers with `npm run dev` as usual.

---

**User:**
okay is it fully setup for me to start writing tests now?

**Assistant:**
Yes, you can start writing tests now. Put them in `e2e/tests/app.spec.ts` (or any other `*.spec.ts` file in `e2e/tests/`) and run them with `cd e2e && npm test`.

**Not checked yet:** a full real run of `npm test`. I've checked the pieces separately: the backend starts with the test settings, Playwright loads the config and finds the spec file, and the port script works. Running the whole thing would stop your dev servers and wipe your local database, so I haven't done it. Running it once before you write tests would confirm the setup. With no tests yet, it should start Supabase, both servers and Chromium, then pass with 0 tests.

**Two things to know as you write:**
- **The database is empty after each reset.** Your tests have to create any user they log in as. They can sign up through the UI, or call your backend's auth endpoint before the test.
- **Your editor may flag `process.env` in `playwright.config.ts`** because `e2e/` has no `@types/node`. Tests still run. I can add `@types/node` and a `tsconfig.json` if you want.

Should I run `npm test` in `e2e/` once now? It will stop your dev servers on ports 3000 and 5173 and reset your local Supabase database.

---

**User:**
yes make sure it works

**Assistant:**
_(Ran `npm test` in `e2e/`. Then, because Playwright doesn't start its servers when there are zero tests, started both servers with the config's commands, checked them with curl, took a Chromium screenshot with `npx playwright screenshot`, signed up a throwaway user, stopped the servers and reset the database.)_

Yes, it works locally. Every part of the setup ran successfully on your machine.

| Step | Result |
|---|---|
| Stop your dev servers on 3000 and 5173 | Both stopped |
| Start Docker, the local Supabase, and reset the database | Done; migrations applied |
| `playwright test` | Passed with 0 tests |
| Backend started the way the config starts it | `/docs` returned 200 |
| Frontend started the way the config starts it | Returned 200 |
| CORS from the frontend to the backend | Allowed (204) |
| Chromium loads the app | Rendered the Amherst Pulse welcome page with the "Get Started" button |
| Backend talks to the local Supabase | `POST /auth/signup` returned 201 for a throwaway user |

With zero tests, Playwright exits before starting its servers. So I started both servers myself with the same commands and settings as `playwright.config.ts`. Once your spec has a test, Playwright starts them itself.

Afterwards I stopped the servers I'd started and reset the database again, so the throwaway user is gone. Docker and the local Supabase are still running.

**Still to do:**
- **Restart your dev servers** with `npm run dev` in `backend/` and `frontend/`; the run stopped them. Your old backend terminal's `tsx watch` may still be sitting there idle, so close it first.
- **CI hasn't run yet.** It will on your first push or PR to `main`. If it fails, the Playwright report is attached to the run as an artifact.
- **Optional:** the Supabase CLI says v3.6.0 is out (you have v2.121.0). It doesn't affect anything now.

You can start writing tests in `e2e/tests/app.spec.ts` and run them with `cd e2e && npm test`.

---

**User:**
/session-report

**Assistant:**
_(Asked for the report title → **E2E testing infra + CI**, and for the main takeaways → the user chose to type them, and they will be added verbatim.)_
