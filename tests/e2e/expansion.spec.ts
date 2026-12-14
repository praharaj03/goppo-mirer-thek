import {expect,test} from "@playwright/test";

for(const width of [390,1440])test("home layout at "+width,async({page})=>{
 await page.setViewportSize({width,height:844});
 await page.emulateMedia({reducedMotion:"reduce"});
 await page.goto("/",{waitUntil:"domcontentloaded"});
 await expect(page.locator(".cinematic-hero")).toBeVisible();
 await page.evaluate(()=>document.fonts.ready);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const hero=page.locator(".cinematic-hero");
 await expect(hero.locator("img")).toHaveJSProperty("complete",true,{timeout:20000});
 if(process.env.GMT_VISUAL==="1")await expect(hero).toHaveScreenshot("hero-"+width+".png",{animations:"disabled",maxDiffPixelRatio:.005});
});
test("keyboard navigation dismisses the phone drawer and restores focus",async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto("/settings",{waitUntil:"domcontentloaded"});
 const menu=page.getByRole("button",{name:"Open navigation"});
 await menu.click();
 await expect(menu).toHaveAttribute("aria-expanded","true");
 await page.keyboard.press("Escape");
 await expect(menu).toBeFocused();
 expect(await page.evaluate(()=>window.dispatchEvent(new KeyboardEvent("keydown",{key:"F12",cancelable:true})))).toBe(true);
});
