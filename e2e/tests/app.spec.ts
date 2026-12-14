import { test, expect } from "@playwright/test";

test("sign up and create collection", async ({ page }) => {
  await page.goto("http://localhost:5173/");
  await page.getByRole("textbox", { name: "Username" }).click();
  await page.getByRole("button", { name: "Sign up" }).click();
  await page.getByRole("textbox", { name: "Username" }).click();
  await page.getByRole("textbox", { name: "Username" }).fill("newuser");
  await page.getByRole("textbox", { name: "Username" }).press("Tab");
  await page.getByRole("textbox", { name: "Password" }).fill("newuser");
  await page.getByRole("button", { name: "Sign Up" }).click();
  await page.getByRole("button", { name: "Create" }).click();
  await page.getByRole("button", { name: "New Collection" }).click();
  await page
    .getByRole("textbox", { name: "e.g. Study Spots on Campus" })
    .click();
  await page
    .getByRole("textbox", { name: "e.g. Study Spots on Campus" })
    .fill("Brand new Collection");
  await page
    .getByRole("textbox", { name: "e.g. Study Spots on Campus" })
    .click();
  await page
    .getByRole("textbox", { name: "e.g. Study Spots on Campus" })
    .fill("Brand New Collection");
  await page
    .getByRole("textbox", { name: "What's your collection all" })
    .click();
  await page
    .getByRole("textbox", { name: "What's your collection all" })
    .fill("exciting collection");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Sharing" }).click();
  await page.getByRole("radio", { name: "Public Anyone can find and" }).check();
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByRole("link", { name: "My Collections" }).click();
  await expect(
    page.getByRole("link", { name: "Brand New Collection" }),
  ).toBeVisible();
});

test.describe("signed in", () => {
  const username = `user_${Date.now()}`;
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    await page.goto("http://localhost:5173/");
    await page.getByRole("textbox", { name: "Username" }).click();
    await page.getByRole("textbox", { name: "Username" }).fill(username);
    await page.getByRole("textbox", { name: "Username" }).press("Tab");
    await page.getByRole("textbox", { name: "Password" }).fill("password");
    await page.getByRole("button", { name: "Sign up" }).click();
    await page.getByRole("button", { name: "Sign Up" }).click();
    await expect(page.getByRole("button", { name: "Create" })).toBeVisible();
    await page.close();
  });

  // Logs in as the created user before each test in this block
  test.beforeEach(async ({ page }) => {
    await page.goto("http://localhost:5173/");
    await page.getByRole("textbox", { name: "Username" }).click();
    await page.getByRole("textbox", { name: "Username" }).fill(username);
    await page.getByRole("textbox", { name: "Username" }).press("Tab");
    await page.getByRole("textbox", { name: "Password" }).fill("password");
    await page.getByRole("button", { name: "Log In" }).click();
  });

  test("create pin", async ({ page }) => {
    await page.getByRole("link", { name: "My Pins" }).click();
    await page.getByRole("button", { name: "Create" }).click();
    await page.getByRole("button", { name: "New Pin" }).click();
    await page
      .getByRole("searchbox", { name: "Search for a pin location" })
      .click();
    await page
      .getByRole("searchbox", { name: "Search for a pin location" })
      .fill("Du Bois Library Amherst");
    await page
      .getByRole("button", { name: "Du Bois Library, Amherst, MA" })
      .click();
    await page.getByRole("textbox", { name: "e.g. Du Bois library" }).click();
    await page
      .getByRole("textbox", { name: "e.g. Du Bois library" })
      .fill("Library");
    await page
      .getByRole("textbox", { name: "e.g. Du Bois library" })
      .press("Tab");
    await page
      .getByRole("textbox", { name: "What's happening here?" })
      .fill("meeting");
    await page.getByRole("button", { name: "Next" }).click();
    await page.locator('input[type="date"]').first().fill("2026-12-16");
    await page.getByRole("textbox", { name: "From Time" }).fill("17:24");
    await page.getByRole("textbox", { name: "To Time" }).fill("20:27");
    await page.getByRole("button", { name: "Create" }).nth(1).click();
    await page.getByRole("link", { name: "Home", exact: true }).click();
    await page.getByRole("link", { name: "My Pins" }).click();
    await expect(
      page.getByRole("heading", { name: "Library", exact: true }),
    ).toBeVisible();
  });

  test("add pin to collection", async ({ page }) => {
    await page.getByRole("link", { name: "My Collections" }).click();
    await page.getByRole("button", { name: "Create" }).click();
    await page.getByRole("button", { name: "New Pin" }).click();
    await page
      .getByRole("searchbox", { name: "Search for a pin location" })
      .click();
    await page
      .getByRole("searchbox", { name: "Search for a pin location" })
      .fill("Lederle Graduate Research Tower Amherst");
    await page
      .getByRole("button", {
        name: "Lederle Graduate Research Tower, North Pleasant Street, Amherst, MA, USA",
        exact: true,
      })
      .click();
    await page.getByRole("textbox", { name: "e.g. Du Bois library" }).click();
    await page
      .getByRole("textbox", { name: "e.g. Du Bois library" })
      .fill("Lederle meeting");
    await page
      .getByRole("textbox", { name: "e.g. Du Bois library" })
      .press("Tab");
    await page
      .getByRole("textbox", { name: "What's happening here?" })
      .fill("LGRC event");
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByRole("textbox").first().fill("2026-12-16");
    await page.getByRole("checkbox", { name: "All day" }).check();
    await page.getByRole("button", { name: "Create" }).nth(1).click();
    await page.getByRole("link", { name: "My Pins" }).click();
    await expect(
      page.getByRole("heading", { name: "Lederle meeting" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "My Collections" }).click();
    await page.getByRole("button", { name: "Create" }).click();
    await page.getByRole("button", { name: "New Collection" }).click();
    await page
      .getByRole("textbox", { name: "e.g. Study Spots on Campus" })
      .click();
    await page
      .getByRole("textbox", { name: "e.g. Study Spots on Campus" })
      .fill("Lederle pins");
    await page
      .getByRole("textbox", { name: "What's your collection all" })
      .click();
    await page
      .getByRole("textbox", { name: "What's your collection all" })
      .fill("For pins in lederle");
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByRole("button", { name: "Lederle meeting Lederle" }).click();
    await page.getByRole("button", { name: "Next" }).click();
    await page
      .locator("label")
      .filter({ hasText: "PublicAnyone can find and" })
      .click();
    await page
      .getByRole("radio", { name: "Public Anyone can find and" })
      .check();
    await page.getByRole("button", { name: "Save" }).click();
    await expect(
      page.getByRole("link", { name: "Lederle pins (no image)" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Lederle pins (no image)" }).click();
    await expect(
      page.getByRole("button", { name: "Lederle meeting Lederle" }),
    ).toBeVisible();
  });
});
