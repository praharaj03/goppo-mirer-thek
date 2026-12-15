import { expect, test } from "@playwright/test";

test("a Bengali story in the sitemap resolves to its own canonical URL", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  const locs = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), (match) => new URL(match[1]));
  const bengaliStory = locs.find(
    (url) => url.pathname.startsWith("/story/") && /[\u0980-\u09ff]/.test(decodeURIComponent(url.pathname)),
  );
  expect(bengaliStory).toBeDefined();
  const response = await request.get(bengaliStory!.pathname, { headers: { "User-Agent": "Twitterbot/1.0" } });
  expect(response.status()).toBe(200);
  expect(await response.text()).toContain(`<link rel="canonical" href="${bengaliStory!.href}"`);
});

test("story metadata uses its canonical path and private routes stay outside the sitemap", async ({
  request,
}) => {
  const page = await request.get("/story/cMy63zEbB_s", { headers: { "User-Agent": "Twitterbot/1.0" } });
  const html = await page.text();
  expect(html).toContain("BreadcrumbList");
  expect(html).toContain("CreativeWork");
  expect(html).toMatch(/rel="canonical" href="[^"]+\/story\/[^"]+-cMy63zEbB_s"/);
  const map = await (await request.get("/sitemap.xml")).text();
  expect(map).not.toMatch(/\/(?:library|wrapped|admin|settings|requests|profile)</);
  expect((await request.get("/playlist/unknown")).status()).toBe(404);
});
