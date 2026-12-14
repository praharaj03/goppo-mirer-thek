import { expect, test } from "@playwright/test";

test("each document gets a fresh nonce, with no inline script permission", async ({request}) => {
  const first = await request.get("/");
  const second = await request.get("/");
  const csp = first.headers()["content-security-policy"];
  const nonce = csp.match(/'nonce-([a-z0-9]+)'/i)?.[1];
  expect(nonce).toBeTruthy();
  expect(second.headers()["content-security-policy"]).not.toContain(nonce);
  expect(csp.match(/script-src [^;]*/)?.[0]).not.toContain("'unsafe-inline'");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(await first.text()).toContain('nonce="' + nonce + '"');
});

test("private API responses stay uncached and mutations require a browser origin",async ({request,baseURL}) => {
  const privatePage = await request.get("/api/library");
  expect(privatePage.headers()["cache-control"]).toContain("no-store");
  const missing = await request.put("/api/library",{data:{}});
  expect(missing.status()).toBe(403);
  const upload = await request.post("/api/admin/images",{headers:{Origin:new URL(baseURL!).origin},data:"unused"});
  expect([401,503]).toContain(upload.status());
});

test("the bell opts in and the app uses remote images",async ({page}) => {
  await page.goto("/",{waitUntil:"domcontentloaded"});
  await expect(page.locator(".hero-art")).toHaveAttribute("src", /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\//);
  await expect(page.locator(".story-image").first()).toHaveAttribute("src",/^https:\/\/i\.ytimg\.com\/vi\//);
  const bell = page.getByRole("button",{name:"Notifications",exact:true});
  await bell.click();
  const toggle = page.getByRole("checkbox",{name:"GMT release notifications"});
  await toggle.check();
  await expect(toggle).toBeChecked();
  await page.keyboard.press("Escape");
  await page.reload();
  await bell.click();
  await expect(toggle).toBeChecked();
  await toggle.uncheck();
});
