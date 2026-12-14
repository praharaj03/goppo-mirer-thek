import { test, expect } from "@playwright/test";

test("the portrait and keyboard volume slider use the GMT controls", async ({ page }) => {
  await page.goto("/",{waitUntil:"domcontentloaded"});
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
  await page.goto("/",{waitUntil:"domcontentloaded"});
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

test("only videos are browsable, including from old filter links", async ({ page }) => {
  for (const path of ["/", "/explore?upload=shorts", "/trending", "/statistics"]) {
    await page.goto(path, {waitUntil:"domcontentloaded"});
    await expect(page.locator("main")).toBeVisible();
    await expect(page.locator('a[href="/shorts"], a[href="/live"], a[href="/posts"], .upload-tabs')).toHaveCount(0);
    if (path.startsWith("/explore")) {
      await expect(page.locator(".story-card").first()).toBeVisible();
      await expect(page.locator(".results-toolbar")).toContainText("videos");
      await expect(page).toHaveURL(/\/explore$/);
    }
  }
});

test("retired channel pages render the missing page", async ({ page }) => {
  for (const path of ["/shorts", "/live", "/posts"]) {
    await page.goto(path, {waitUntil:"domcontentloaded"});
    await expect(page.getByRole("heading", {name:"A page from another story"})).toBeVisible();
  }
});

test("artist aliases share one profile and Blob portraits appear across the library", async ({ page }) => {
  await page.goto("/artists",{waitUntil:"domcontentloaded"});
  const mir = page.locator('.people-grid a[href="/artist/mir-afsar-ali"]');
  await expect(mir).toHaveCount(1);
  const mirCount = (await mir.locator("p").last().innerText()).split(" ")[0];
  await expect(page.locator(".people-grid h2").getByText("Mir", { exact: true })).toHaveCount(0);
  await expect(mir.locator("img")).toHaveAttribute("src", /mir-afsar-ali/);
  await page.goto("/artist/mir",{waitUntil:"domcontentloaded"});
  await expect(page).toHaveURL(/\/artist\/mir-afsar-ali/);
  await expect(page.locator(".profile-header h1")).toHaveText("Mir Afsar Ali");
  await expect(page.locator(".results-toolbar strong")).toHaveText(mirCount);
  await expect(page.locator(".profile-header img")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/authors",{waitUntil:"domcontentloaded"});
  const author = page.locator('.people-grid a[href="/author/arthur-conan-doyle"]');
  await expect(author.locator("img")).toHaveAttribute("src", /arthur-conan-doyle/);
  await author.click();
  await expect(page.locator(".profile-header img")).toBeVisible();
  await expect(page.getByRole("link", { name: "Portrait source" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("sharing and playback links work without login",async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(navigator,"share",{value:async(data:ShareData)=>{document.body.dataset.shared=data.url}}));
  await page.goto("/",{waitUntil:"domcontentloaded"});
  const dock=page.locator(".player-dock");
  await dock.getByRole("button",{name:"Share current story"}).click();
  await expect(page.locator("body")).toHaveAttribute("data-shared",/\/story\/.+/);
  await expect(dock.getByRole("link",{name:"Listen on YouTube"})).toHaveAttribute("href",/^https:\/\/www\.youtube\.com\/watch\?v=/);
});
test.describe("phone playback",()=>{
 test.use({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
 test("device volume and mobile options are accessible",async({page})=>{
   await page.goto("/",{waitUntil:"domcontentloaded"});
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
