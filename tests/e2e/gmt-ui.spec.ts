import { test, expect } from "@playwright/test";

test("the portrait and keyboard volume slider use the GMT controls", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".brand img")).toHaveAttribute("src", /mir-loader-portrait/);
  const volume = page.getByRole("slider", { name: "Volume" });
  await volume.press("Home");
  await expect(volume).toHaveAttribute("aria-valuenow", "0");
  await volume.press("ArrowRight");
  await expect(volume).toHaveAttribute("aria-valuenow", "1");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Adjust volume" }).click();
  await expect(volume).toBeVisible();
  await volume.press("End");
  await expect(volume).toHaveAttribute("aria-valuenow", "100");
});

test("custom GMT account screens switch modes without submitting credentials", async ({ page }) => {
  await page.goto("/");
  const button = page.getByRole("button", { name: "Sign in", exact: true });
  test.skip(!(await button.count()), "Clerk is not configured");
  await button.click();
  const dialog = page.getByRole("dialog", { name: "GMT account" });
  await expect(dialog.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  await dialog.getByRole("button", { name: "Create account" }).click();
  await expect(dialog.getByRole("heading", { name: "Create your account" })).toBeVisible();
  await expect(dialog.getByLabel("First name")).toHaveAttribute("required", "");
  await expect(dialog.getByLabel("Last name")).toHaveAttribute("required", "");
  await dialog.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(dialog.getByLabel("First name")).toHaveCount(0);
  await dialog.getByRole("button", { name: "Use an email code" }).click();
  await expect(dialog.getByRole("heading", { name: "Sign in by email" })).toBeVisible();
  await dialog.getByRole("button", { name: "Back to sign in" }).click();
  await dialog.getByRole("button", { name: "Forgot password?" }).click();
  await expect(dialog.getByRole("heading", { name: "Reset your password" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("Videos and Shorts have separate grids, rankings and queues", async ({ page }) => {
  await page.goto("/");
  const tabs = page.getByRole("navigation", { name: "Upload type" });
  await expect(tabs.getByRole("link", { name: "Videos" })).toHaveAttribute("aria-current", "page");
  await expect(page.locator('[data-upload="shorts"]')).toHaveCount(0);
  await tabs.getByRole("link", { name: "Shorts" }).click();
  await expect(page).toHaveURL(/\/shorts$/);
  await expect(tabs.getByRole("link", { name: "Shorts" })).toHaveAttribute("aria-current", "page");
  await expect(page.locator('[data-upload="videos"]')).toHaveCount(0);
  const cards = page.locator('[data-upload="shorts"]');
  const sorts = page.getByRole("group", { name: "Sort Shorts" });
  for (const name of ["Popular", "Oldest", "Latest"]) {
    const button = sorts.getByRole("button", { name });
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
  }
  if (await cards.count()) {
    const cover = cards.first().locator(".short-play");
    const box = await cover.boundingBox();
    expect(box!.height).toBeGreaterThan(box!.width);
    await page.route("https://www.youtube.com/iframe_api", (route) => route.abort());
    await cover.click();
    await page.getByRole("button", { name: "Show playback queue" }).click();
    if ((await cards.count()) < 24) await expect(page.locator(".queue-row")).toHaveCount(await cards.count());
  } else await expect(page.getByText("No Shorts available")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.goto("/trending");
  await tabs.getByRole("button", { name: "Shorts" }).click();
  await expect(page).toHaveURL(/upload=shorts/);
  await page.reload();
  await expect(tabs.getByRole("button", { name: "Shorts" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('[data-upload="videos"]')).toHaveCount(0);
});

test("artist aliases share one profile and Blob portraits appear across the library", async ({ page }) => {
  await page.goto("/artists");
  const mir = page.locator('.people-grid a[href="/artist/mir-afsar-ali"]');
  await expect(mir).toHaveCount(1);
  const mirCount = (await mir.locator("p").last().innerText()).split(" ")[0];
  await expect(page.locator(".people-grid h2").getByText("Mir", { exact: true })).toHaveCount(0);
  await expect(mir.locator("img")).toHaveAttribute("src", /mir-afsar-ali/);
  await page.goto("/artist/mir");
  await expect(page).toHaveURL(/\/artist\/mir-afsar-ali/);
  await expect(page.locator(".profile-header h1")).toHaveText("Mir Afsar Ali");
  await expect(page.locator(".results-toolbar strong")).toHaveText(mirCount);
  await expect(page.locator(".profile-header img")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/authors");
  const author = page.locator('.people-grid a[href="/author/arthur-conan-doyle"]');
  await expect(author.locator("img")).toHaveAttribute("src", /arthur-conan-doyle/);
  await author.click();
  await expect(page.locator(".profile-header img")).toBeVisible();
  await expect(page.getByRole("link", { name: "Portrait source" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("channel tabs, sharing and playback links work without login",async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(navigator,"share",{value:async(data:ShareData)=>{document.body.dataset.shared=data.url}}));
  await page.goto("/posts");
  await expect(page.getByRole("link",{name:"All posts on YouTube"})).toHaveAttribute("href",/\/posts$/);
  await page.locator('main a[href="/live"]').first().click();
  await expect(page.getByRole("heading",{name:"Live and upcoming"})).toBeVisible();
  const dock=page.locator(".player-dock");
  await dock.getByRole("button",{name:"Share current story"}).click();
  await expect(page.locator("body")).toHaveAttribute("data-shared",/\/story\/.+/);
  await expect(dock.getByRole("link",{name:"Listen on YouTube"})).toHaveAttribute("href",/^https:\/\/www\.youtube\.com\/watch\?v=/);
});
test.describe("phone playback",()=>{
 test.use({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
 test("device volume and mobile options are accessible",async({page})=>{
   await page.goto("/posts");
   await page.getByRole("button",{name:"Device volume"}).click();
   await expect(page.locator(".hardware-hint")).toBeVisible();
   await page.getByRole("button",{name:"More playback options"}).click();
   const menu=page.locator("#story-options");
   await expect(menu.getByRole("link",{name:"Listen on YouTube"})).toBeVisible();
   await expect(menu.getByRole("button",{name:"Share"})).toBeVisible();
   await menu.getByRole("button",{name:"Like",exact:true}).click();
   await expect(page.getByRole("dialog",{name:"GMT account"})).toBeVisible();
 });
});
