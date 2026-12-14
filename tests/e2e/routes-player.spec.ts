import { test,expect } from "@playwright/test";
test("every public navigation destination serves a working page",async({page})=>{test.setTimeout(90000);const errors:string[]=[];page.on("pageerror",e=>errors.push(e.message));for(const path of ["/stories","/genres","/genre/horror","/playlists","/authors","/author/arthur-conan-doyle","/artists","/artist/mir-afsar-ali","/characters","/character/taranath-tantrik","/latest","/trending","/statistics","/calendar","/surprise","/library","/library/history","/library/watch-later","/library/bookmarks","/profile","/about","/contact","/privacy","/terms"]){const response=await page.goto(path);expect(response?.status(),path).toBe(200);await expect(page.locator("main h1").first(),path).toBeVisible();}expect(errors).toEqual([]);});
test("desktop theme preference survives reload",async({page})=>{await page.goto("/");await page.getByRole("button",{name:"Switch to light theme"}).click();await expect(page.locator("html")).toHaveAttribute("data-theme","light");await page.reload();await expect(page.locator("html")).toHaveAttribute("data-theme","light");await page.getByRole("button",{name:"Switch to dark theme"}).click();await expect(page.locator("html")).toHaveAttribute("data-theme","dark");});
test("personal data deletion prompts guests to log in",async({page})=>{
  await page.goto("/settings");
  await page.getByRole("button",{name:"Delete personal data",exact:true}).click();
  await expect(page.getByRole("dialog",{name:"GMT account"})).toBeVisible();
});
test("cached video API paginates and does not fabricate metrics",async({request})=>{const r=await request.get("/api/videos?limit=10&page=2");expect(r.status()).toBe(200);const result=await r.json();expect(result.stories).toHaveLength(10);expect(result.total).toBeGreaterThanOrEqual(90);expect(result.page).toBe(2);for(const s of result.stories){if(s.fromFeed){expect(s.views===null||Number.isInteger(s.views)).toBe(true);expect(s.likes).toBeNull();}else if(result.source==="reference-catalog"){expect(s.views).toBeNull();expect(s.likes).toBeNull();}}const search=await request.get("/api/catalog?q=তারানাথ&limit=100");expect((await search.json()).total).toBeGreaterThanOrEqual(3);});
test("player API controls, bookmarks, visibility and progress integrate with the website",async({page})=>{
 await mockPlayer(page);
 await page.goto("/settings");await page.getByRole("checkbox",{name:/Remember my place/}).check();await page.goto("/");await page.getByRole("button",{name:"Listen now",exact:true}).click();const dock=page.getByRole("region",{name:"YouTube story player"});await expect(dock).toBeVisible();await expect(dock.getByRole("button",{name:"Pause",exact:true})).toBeVisible();await dock.getByRole("button",{name:"Maximize video"}).click();await expect(dock).toHaveClass(/expanded/);await dock.getByRole("button",{name:"Minimize video"}).click();await expect(dock).not.toHaveClass(/expanded/);await dock.getByRole("button",{name:"Pause",exact:true}).click();await expect(dock.getByRole("button",{name:"Play",exact:true})).toBeVisible();await dock.getByRole("button",{name:"Bookmark current moment"}).click();await expect(page.getByRole("dialog",{name:"GMT account"})).toBeVisible();await page.keyboard.press("Escape");const frame=await dock.locator("iframe").boundingBox();expect(frame?.width).toBeGreaterThanOrEqual(200);expect(frame?.height).toBeGreaterThanOrEqual(200);await page.setViewportSize({width:390,height:844});const mobileFrame=await dock.locator("iframe").boundingBox();expect(mobileFrame?.width).toBeGreaterThanOrEqual(200);expect(mobileFrame?.height).toBeGreaterThanOrEqual(200);await expect.poll(async()=>(await page.locator(".sidebar").boundingBox())?.x||0).toBeLessThan(-200);await page.screenshot({path:"test-results/player-mobile.png",fullPage:false});await dock.getByRole("button",{name:"Close player"}).click();await expect(page.getByRole("heading",{name:"Continue listening"})).toHaveCount(0);await page.goto("/library/history");await expect(page.getByRole("button",{name:"Sign in to your library"})).toBeVisible();
});

async function mockPlayer(page:import("@playwright/test").Page){
 await page.route("https://www.youtube.com/iframe_api",route=>route.fulfill({contentType:"application/javascript",body:`
 window.YT={Player:class {constructor(node,options){this.options=options;this.time=120;this.state=1;this.iframe=document.createElement('iframe');this.iframe.title='Mock YouTube API integration boundary';this.iframe.src='about:blank';node.replaceWith(this.iframe);setTimeout(()=>{options.events.onReady();options.events.onStateChange({data:1});},0);}playVideo(){this.state=1;this.options.events.onStateChange({data:1});}pauseVideo(){this.state=2;this.options.events.onStateChange({data:2});}seekTo(time){this.time=time;}getCurrentTime(){return this.time;}getDuration(){return 4000;}getPlayerState(){return this.state;}setVolume(){}setPlaybackRate(){}destroy(){this.iframe.remove();}getIframe(){return this.iframe;}}};window.onYouTubeIframeAPIReady();`}));
}

test("rain ambience follows playback with an independent volume on desktop and mobile", async ({page})=>{
  await mockPlayer(page);
  await page.addInitScript(()=>{
    const create = AudioContext.prototype.createGain;
    AudioContext.prototype.createGain=function(){
      const node=create.call(this);
      Object.defineProperty(window,"rainGain",{value:node,configurable:true});
      return node;
    }
  });
  await page.goto("/");
  const dock=page.locator(".player-dock");
  const settings=dock.getByRole("button",{name:"Rain sound settings"});
  const rain=dock.getByRole("switch",{name:"Rain sound"});
  const state=()=>page.evaluate(()=>(window as Window & {rainGain?:GainNode}).rainGain?.context.state);
  await settings.click();
  await expect(rain).not.toBeChecked();
  await rain.click();
  await expect.poll(state).toBe("suspended");
  await page.getByRole("button",{name:"Listen now",exact:true}).click();
  await expect.poll(state).toBe("running");
  await settings.click();
  await dock.getByRole("slider",{name:"Rain volume"}).press("End");
  await expect.poll(()=>page.evaluate(()=>(window as Window & {rainGain?:GainNode}).rainGain?.gain.value)).toBeCloseTo(1,2);
  await expect(dock.getByRole("slider",{name:"Volume",exact:true})).toHaveAttribute("aria-valuenow","80");
  await page.keyboard.press("Escape");
  await dock.getByRole("button",{name:"Pause",exact:true}).click();
  await expect.poll(state).toBe("suspended");
  await page.setViewportSize({width:390,height:844});
  await dock.getByRole("button",{name:"Play",exact:true}).click();
  await expect.poll(state).toBe("running");
  await settings.click();
  await expect(rain).toBeChecked();
  await rain.click();
  await expect.poll(state).toBe("closed");
});

test("a release check refreshes the catalog without remounting a playing video",async({page})=>{
  await mockPlayer(page);
  await page.route("**/api/releases",route=>route.fulfill({json:{version:"new-release"}}));
  await page.goto("/");
  await page.getByRole("button",{name:"Listen now",exact:true}).click();
  const dock=page.getByRole("region",{name:"YouTube story player"});
  await expect(dock.getByRole("button",{name:"Pause",exact:true})).toBeVisible();
  const iframe=dock.locator("iframe");
  await iframe.evaluate(el=>el.setAttribute("data-original","true"));
  const refresh=page.waitForResponse(response=>response.request().headers()["rsc"]==="1"&&new URL(response.url()).pathname==="/");
  await page.evaluate(()=>window.dispatchEvent(new Event("online")));
  await (await refresh).finished();
  await expect(iframe).toHaveAttribute("data-original","true");
  await expect(dock.getByRole("button",{name:"Pause",exact:true})).toBeVisible();
  await dock.getByRole("button",{name:"Maximize video"}).click();
  await dock.getByRole("button",{name:"Video quality options"}).click();
  await expect(page.locator(".toast")).toContainText("Quality");
  await dock.getByRole("button",{name:"Minimize video"}).click();
  await expect(iframe).toHaveAttribute("data-original","true");
});