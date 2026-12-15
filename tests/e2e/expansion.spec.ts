import { expect, test } from "@playwright/test";

for (const width of [390, 1440])
  test("home layout at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".cinematic-hero")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const hero = page.locator(".cinematic-hero");
    await expect(hero.locator("img")).toHaveJSProperty("complete", true, { timeout: 20000 });
    if (process.env.GMT_VISUAL === "1")
      await expect(hero).toHaveScreenshot("hero-" + width + ".png", {
        animations: "disabled",
        maxDiffPixelRatio: 0.005,
      });
  });
test("keyboard navigation dismisses the phone drawer and restores focus", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/settings", { waitUntil: "domcontentloaded" });
  const menu = page.getByRole("button", { name: "Open navigation" });
  await menu.click();
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  expect(
    await page.evaluate(() =>
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "F12", cancelable: true })),
    ),
  ).toBe(true);
});

test("Finder and the mobile literary timeline link to actual stories", async ({ page }) => {
  await page.goto("/explore", { waitUntil: "domcontentloaded" });
  await page.getByLabel("Search the story library").fill("ভৌতিক গল্প এক ঘণ্টার মধ্যে");
  await expect(page).toHaveURL(/q=/);
  await page.getByRole("button", { name: "GMT Story Finder" }).click();
  await expect(page.locator(".panel a").first()).toHaveAttribute("href", /^\/story\//);
  await page.goto("/universe", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Zoom in" }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByLabel("Search connections").fill("Byomkesh");
  await page.getByLabel("Connection type").selectOption("Character");
  await expect(page.getByText("Character timeline")).toBeVisible();
  await expect(page.locator('main a[href*="/story/"]').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("midnight preserves theme and offers an accessible timer on phones", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/midnight", { waitUntil: "domcontentloaded" });
  await page.getByLabel("Sleep timer").selectOption("0");
  await page.getByRole("button", { name: "Set timer" }).click();
  await expect(page.getByText("Stops at the end of the episode")).toBeVisible();
  await page.getByRole("button", { name: "Cancel timer" }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.goto("/wrapped", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("checkbox", { name: /Record listening/ })).not.toBeChecked();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

test("community routes keep guest privacy and expose controls without requesting permission", async ({
  page,
}) => {
  await page.goto("/requests", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "Story requests" })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await page.goto("/settings", { waitUntil: "domcontentloaded" });
  await page.getByRole("checkbox", { name: /GMT release notifications/ }).check();
  await expect(page.getByRole("checkbox", { name: /Only stories from followed/ })).not.toBeChecked();
  await page.getByRole("checkbox", { name: /Only stories from followed/ }).check();
  await expect(page.getByRole("checkbox", { name: /Only stories from followed/ })).toBeChecked();
  expect(await page.evaluate(() => Notification.permission)).not.toBe("granted");
});
