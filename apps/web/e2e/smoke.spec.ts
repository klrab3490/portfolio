import { expect, test, type Page } from "@playwright/test";

/** Fails the test on uncaught page errors. */
function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

test("home shows the hero and current role", async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto("/");
  await expect(page).toHaveTitle(/Rahul A B/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Currently / })).toBeVisible();
  expect(errors).toEqual([]);
});

test("primary navigation reaches every page", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Primary" });
  for (const [name, path] of [
    ["Projects", "/projects"],
    ["About", "/about"],
    ["Contact", "/contact"],
    ["Home", "/"],
  ] as const) {
    await nav.getByRole("link", { name, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${path === "/" ? "/$" : path}`));
    await expect(nav.getByRole("link", { name, exact: true })).toHaveAttribute("aria-current", "page");
  }
});

test("about lists experience and internships", async ({ page }) => {
  await page.goto("/about");
  await expect(page.getByRole("heading", { name: "Experience" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Internships" })).toBeVisible();
  await expect(page.getByText("Current", { exact: true }).first()).toBeVisible();
});

test("theme toggle switches between light and dark", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const html = page.locator("html");
  await expect(html).not.toHaveClass(/dark/);
  await page.getByRole("button", { name: "Switch to dark theme" }).first().click();
  await expect(html).toHaveClass(/dark/);
  await page.getByRole("button", { name: "Switch to light theme" }).first().click();
  await expect(html).not.toHaveClass(/dark/);
});

test("mobile menu opens and closes after navigating", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  const menu = page.getByRole("navigation", { name: "Mobile" });
  await expect(menu).toBeVisible();
  await menu.getByRole("link", { name: "About" }).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(menu).toBeHidden();
});

test("contact form has the required fields", async ({ page }) => {
  await page.goto("/contact");
  await expect(page.getByLabel("Your email")).toBeVisible();
  await expect(page.getByLabel("Message")).toBeVisible();
  await expect(page.getByRole("button", { name: "Send message" })).toBeEnabled();
});

test("unknown pages show the 404 page", async ({ page }) => {
  const res = await page.goto("/projects/this-project-does-not-exist");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});

test("SEO files are served", async ({ request }) => {
  for (const path of ["/sitemap.xml", "/robots.txt", "/icon.svg", "/apple-icon.png", "/opengraph-image"]) {
    expect((await request.get(path)).status(), path).toBe(200);
  }
});

test.describe("projects", () => {
  // CI builds without Supabase, so there are no projects to click through there.
  test.beforeEach(async ({ page }) => {
    await page.goto("/projects");
    test.skip((await page.locator("article").count()) === 0, "no projects (Supabase not configured)");
  });

  test("category filter narrows the grid and updates the URL", async ({ page }) => {
    const filters = page.getByRole("group", { name: "Filter projects by category" }).getByRole("button");
    const category = (await filters.nth(1).innerText()).trim();
    await filters.nth(1).click();
    await expect(page).toHaveURL(new RegExp(`category=${encodeURIComponent(category)}`));
    await expect(filters.nth(1)).toHaveAttribute("aria-pressed", "true");
    // Every card left in the grid carries the chosen category badge.
    const cards = page.locator("article");
    await expect(cards.first()).toBeVisible();
    const count = await cards.count();
    for (let i = 0; i < count; i++) {
      await expect(cards.nth(i).getByText(category, { exact: true }).first()).toBeVisible();
    }
  });

  test("a card opens its project page", async ({ page }) => {
    const firstTitle = page.locator("article h3 a").first();
    const title = (await firstTitle.innerText()).trim();
    await firstTitle.click();
    await expect(page).toHaveURL(/\/projects\/[^/]+$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    await expect(page.getByRole("link", { name: "All projects" })).toBeVisible();
  });

  test("project images load", async ({ page }) => {
    await page.waitForLoadState("networkidle");
    const broken = await page.evaluate(() =>
      [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.alt)
    );
    expect(broken).toEqual([]);
  });
});
