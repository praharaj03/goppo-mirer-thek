import { expect, test } from "@playwright/test";

for (const [device, width] of [["desktop", 1440], ["mobile", 390]] as const) {
  test(`centered portrait during ${device} navigation`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    await page.route("**/stories?*", route => gate.then(() => route.continue()));
    await page.goto("/",{waitUntil:"domcontentloaded"});
    const heading = page.locator("main h1").first();
    const title = await heading.innerText();
    if (device === "desktop") {
      await expect(page.locator(".header-quote")).toHaveText("কিছু ভয়, কিছু রহস্য, কিছু হাসি, কিছু প্রেম — গপ্পো মীরের ঠেক।");
    }
    if (device === "mobile") await page.getByRole("button", { name: "Open navigation" }).click();
    const nav = page.getByRole("navigation", { name: "Discover", exact: true });
    const loader = page.getByRole("status", { name: "Loading page…" });
    try {
      await nav.getByRole("link", { name: "All stories", exact: true }).click();
      await expect(loader).toBeVisible();
      await expect(heading).toHaveText(title);
      const box = await loader.boundingBox();
      expect(box?.width).toBe(72);
      expect(box?.height).toBe(72);
      expect(box!.x + 36).toBeCloseTo(width / 2, 0);
      expect(box!.y + 36).toBeCloseTo(422, 0);
      const portrait = loader.locator("img");
      await expect(portrait).toHaveAttribute("src", /mir-loader-portrait\.jpg/);
      await expect(portrait).toHaveCSS("border-radius", "50%");
      expect(await portrait.boundingBox()).toEqual({ x: width / 2 - 29, y: 422 - 29, width: 58, height: 58 });
      await expect.poll(() => portrait.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      await expect(loader).toHaveCSS("pointer-events", "none");
      await expect(loader.locator(".brand-loader-ring")).toHaveCSS("animation-name", "brand-loader-orbit");
    } finally {
      release();
    }
    await expect(page).toHaveURL(/\/stories$/);
    await expect(loader).toHaveCount(0);
  });
}
