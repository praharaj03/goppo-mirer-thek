import { test,expect } from "@playwright/test";
test("homepage artwork, supplied tagline, and all reference thumbnails load",async({page})=>{await page.goto("/",{waitUntil:"domcontentloaded"});const featured=page.locator(".cinematic-hero h1 a");await expect(featured).toBeVisible();await expect(featured).toHaveAttribute("href",(await page.locator(".story-shelf .story-card-title").first().getAttribute("href"))!);await expect(page.locator(".hero-tagline")).toContainText("কিছু ভয়, কিছু রহস্য, কিছু হাসি, কিছু প্রেম");await expect(page.locator(".hero-tagline")).toHaveCSS("opacity","1");await expect(page.locator(".hero-art")).toBeVisible();await page.locator("img").evaluateAll(images=>images.forEach(image=>(image as HTMLImageElement).loading="eager"));await page.waitForFunction(()=>Array.from(document.images).every(image=>image.complete&&image.naturalWidth>0));await page.evaluate(()=>document.fonts.ready);const broken=await page.locator(".story-shelf").locator("img").evaluateAll(images=>(images as HTMLImageElement[]).filter(i=>i.complete&&i.naturalWidth===0).map(i=>i.src));expect(broken).toEqual([]);await page.screenshot({path:"test-results/home-desktop.png",fullPage:true});});
test("Bengali and transliterated queries find the same verified character",async({page})=>{
  await page.goto("/explore",{waitUntil:"domcontentloaded"});
  const input=page.getByRole("textbox",{name:"Search the story library"});
  const links=page.locator(".story-grid .story-card-title");
  const hrefs=()=>links.evaluateAll(a=>a.map(e=>e.getAttribute("href")));
  await input.fill("তারানাথ");
  await expect(page).toHaveURL(/q=%E0/);
  await expect(page.locator(".story-grid")).toContainText("Panchamundir");
  const bengali=await hrefs();
  expect(bengali.length).toBeGreaterThanOrEqual(4);
  await input.fill("Taranath");
  await expect(page).toHaveURL(/q=Taranath/);
  expect(await hrefs()).toEqual(bengali);
  await page.getByRole("combobox",{name:"Any duration"}).selectOption("medium");
  await expect(page).toHaveURL(/duration=medium/);
  await expect(page.locator(".story-grid")).toContainText("Panchamundir");
  expect((await hrefs()).length).toBeLessThan(bengali.length);
});
test("likes, playlists and private notes require a GMT account",async({page})=>{
  await page.goto("/story/cMy63zEbB_s",{waitUntil:"domcontentloaded"});
  for(const name of ["Like","Add to playlist","Save note"]){
    await page.getByRole("button",{name,exact:true}).click();
    await expect(page.getByRole("dialog",{name:"GMT account"})).toBeVisible();
    await page.keyboard.press("Escape");
  }
  await expect(page.getByRole("button",{name:"Like",exact:true})).toHaveAttribute("aria-pressed","false");
});
test("personal playlists stay private when signed out",async({page})=>{
  await page.goto("/library/playlists",{waitUntil:"domcontentloaded"});
  await expect(page.getByRole("button",{name:"Create playlist",exact:true})).toHaveCount(0);
  await page.getByRole("button",{name:"Sign in to your library"}).click();
  await expect(page.getByRole("dialog",{name:"GMT account"})).toBeVisible();
});
test("settings control consent and library export",async({page})=>{await page.goto("/settings",{waitUntil:"domcontentloaded"});await page.getByRole("checkbox",{name:/Remember my place/}).check();await page.reload();await expect(page.getByRole("checkbox",{name:/Remember my place/})).toBeChecked();await page.getByRole("button",{name:"Export my library"}).click();await expect(page.getByRole("dialog",{name:"GMT account"})).toBeVisible();});
test("admin and cloud mutation APIs reject unconfigured unauthenticated access",async({request,page,baseURL})=>{const headers={Origin:new URL(baseURL!).origin};const admin=await request.post("/api/admin/sync",{headers,data:{mode:"full"}});expect([401,503]).toContain(admin.status());const library=await request.put("/api/library",{headers,data:{data:{},revision:0}});expect([401,503]).toContain(library.status());const crossOrigin=await request.put("/api/library",{headers:{Origin:"https://unrelated.example"},data:{}});expect(crossOrigin.status()).toBe(403);await page.goto("/admin",{waitUntil:"domcontentloaded"});await expect(page.getByRole("heading",{name:"Administrator access required"})).toBeVisible();});
test("mobile navigation, theme, and horizontal fit",async({page})=>{await page.setViewportSize({width:390,height:844});await page.goto("/",{waitUntil:"domcontentloaded"});await expect(page.getByRole("navigation",{name:"Mobile navigation"})).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);await page.getByRole("button",{name:"Open navigation"}).click();await expect(page.getByRole("navigation",{name:"Discover"})).toBeVisible();await page.getByRole("link",{name:"Genres",exact:true}).click();await expect(page.getByRole("heading",{name:"Where will a story take you?."})).toBeVisible();await page.screenshot({path:"test-results/genres-mobile.png",fullPage:true});await page.goto("/",{waitUntil:"domcontentloaded"});await expect(page.locator(".hero-tagline")).toHaveCSS("opacity","1");await page.screenshot({path:"test-results/home-mobile.png",fullPage:true});});
