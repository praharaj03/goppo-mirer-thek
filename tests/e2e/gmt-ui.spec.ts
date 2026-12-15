import { test, expect } from "@playwright/test";
import { mockPlayer } from "./mock-player";

test("network bars track connection quality and recover after going offline", async ({ page, context }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  let delay = 0;
  await page.route("**/offline.html", async route => {
    if (route.request().method() !== "HEAD") return route.continue();
    if (delay < 0) return route.abort();
    if (delay) await new Promise(resolve => setTimeout(resolve, delay));
    await route.fulfill({ status: 200 });
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const signal = page.locator(".header-actions .network-strength");
  const bars = signal.locator(".lit");
  await expect(bars).toHaveCount(5);
  await expect(signal).toHaveCSS("color", "rgb(50, 199, 121)");
  const box = await signal.boundingBox();
  const search = await page.locator(".global-search").boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(search!.x + search!.width);
  expect(box!.x + box!.width).toBeLessThanOrEqual(320);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  const recheck = () => page.evaluate(() => window.dispatchEvent(new Event("online")));
  delay = 360;
  await recheck();
  await expect(bars).toHaveCount(3);
  await expect(signal).toHaveCSS("color", "rgb(247, 154, 54)");
  delay = 650;
  await recheck();
  await expect(bars).toHaveCount(2);
  await expect(signal).toHaveCSS("color", "rgb(244, 94, 94)");
  delay = -1;
  await recheck();
  await expect(signal.locator("svg")).toBeVisible();
  delay = 0;
  await expect(bars).toHaveCount(5, { timeout: 6000 });
  await context.setOffline(true);
  await expect(signal).toHaveText("No connection to GMT");
  await expect(signal.locator("svg")).toBeVisible();
  await context.setOffline(false);
  await expect(bars).toHaveCount(5);
  await page.setViewportSize({ width: 768, height: 1024 });
  await expect(page.locator(".global-search input")).toHaveAttribute("placeholder", "Search stories");
  await expect(signal).toBeInViewport();
});

test("home leads with the latest story and keeps the player hidden until Play", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const sections = page.locator("main > section");
  await expect(sections.nth(0)).toHaveAccessibleName("Featured story");
  await expect(sections.nth(1).locator("h2")).toHaveText("Latest stories");
  await expect(sections.nth(2).locator("h2")).toHaveText(/Most popular|Story picks/);
  await expect(sections.nth(3).locator("h2")).toHaveText("Featured authors");
  const latest = await sections.nth(1).locator(".story-card-title").first().getAttribute("href");
  await expect(sections.first().locator("h1 a")).toHaveAttribute("href", latest!);
  await expect(page.locator(".player-dock")).toBeHidden();
});

test("loading cards follow grid and list layouts until the filter results arrive", async ({ page }) => {
  await page.setViewportSize({width: 320, height: 568});
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/api/browse", async route => {
    await gate;
    await route.continue();
  });
  await page.goto("/explore", { waitUntil: "domcontentloaded" });
  const loading = page.getByRole("status", {name:"Loading stories"});
  try {
    await page.getByLabel("All formats").selectOption("story");
    await expect(loading.locator(".story-cover.skeleton")).toHaveCount(8);
    await page.getByRole("button", {name:"List view"}).click();
    await expect(loading.locator(".story-card-list")).toHaveCount(8);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  } finally {
    release();
  }
  await expect(loading).toBeHidden();
  await expect(page.locator(".story-list .story-card-title").first()).toBeVisible();
});

test("the GMT favicon and sidebar portrait load separately", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", "/logo.png");
  const icon = await page.request.get("/logo.png");
  expect(icon.ok()).toBeTruthy();
  expect(icon.headers()["content-type"]).toContain("image/png");
  const portrait = page.locator(".brand img");
  await expect(portrait).toHaveAttribute("src", /mir-loader-portrait\.jpg/);
  await expect(portrait).toBeVisible();
  await expect.poll(() => portrait.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
});

test("the keyboard volume slider uses the GMT controls", async ({ page }) => {
  await mockPlayer(page);
  await page.goto("/",{waitUntil:"domcontentloaded"});
  await page.getByRole("button", { name: "Listen now", exact: true }).click();
  const volume = page.getByRole("slider", { name: "Volume" });
  await expect(volume).toHaveAttribute("aria-valuenow", "65");
  await volume.press("Home");
  await expect(volume).toHaveAttribute("aria-valuenow", "0");
  await volume.press("ArrowRight");
  await expect(volume).toHaveAttribute("aria-valuenow", "1");
  const frame = page.locator(".player-video iframe");
  await expect(frame).toHaveAttribute("data-volume", "1");
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await frame.evaluate(el => el.setAttribute("data-volume", "37"));
  await expect(volume).toHaveAttribute("aria-valuenow", "37");
  await frame.evaluate(el => el.setAttribute("data-muted", "true"));
  await expect(volume).toHaveAttribute("aria-valuenow", "0");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Adjust volume" }).click();
  await expect(volume).toBeVisible();
  await volume.press("End");
  await expect(volume).toHaveAttribute("aria-valuenow", "100");
  await expect(frame).toHaveAttribute("data-muted", "false");
  await expect(frame).toHaveAttribute("data-volume", "100");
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
  await mockPlayer(page);
  await page.addInitScript(()=>Object.defineProperty(navigator,"share",{value:async(data:ShareData)=>{document.body.dataset.shared=data.url}}));
  await page.goto("/",{waitUntil:"domcontentloaded"});
  const dock=page.locator(".player-dock");
  await page.getByRole("button", { name: "Listen now", exact: true }).click();
  await dock.getByRole("button",{name:"Share current story"}).click();
  await expect(page.locator("body")).toHaveAttribute("data-shared",/\/story\/.+/);
  await expect(dock.getByRole("link",{name:"Listen on YouTube"})).toHaveAttribute("href",/^https:\/\/www\.youtube\.com\/watch\?v=/);
});
test.describe("phone playback",()=>{
 test.use({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
 test("touch screens with writable media volume get the GMT slider", async ({page})=>{
   await mockPlayer(page);
   await page.goto("/",{waitUntil:"domcontentloaded"});
   await page.getByRole("button",{name:"Listen now",exact:true}).click();
   await page.getByRole("button",{name:"Adjust volume"}).tap();
   const volume = page.getByRole("slider",{name:"Volume",exact:true});
   await expect(volume).toHaveAttribute("aria-valuenow", "65");
   await page.locator(".volume-control .wake-slider__track").tap();
   await expect(page.locator(".player-video iframe")).toHaveAttribute("data-volume", "50");
 });
 test("device volume and mobile options are accessible",async({page})=>{
   await mockPlayer(page);
   await page.addInitScript(() => Object.defineProperty(HTMLMediaElement.prototype, "volume", {
     get: () => 1, set: () => {},
   }));
   await page.goto("/",{waitUntil:"domcontentloaded"});
   await page.getByRole("button",{name:"Listen now",exact:true}).click();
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
