import {it,expect} from "vitest";
import {routeCatalog,shellCatalog,searchPage} from "@/lib/catalog-page";
import {normalizeStory} from "@/lib/editorial";
import reference from "@/data/catalog.json";
import type {Catalog} from "@/lib/types";
const stories=reference.stories.map(s=>normalizeStory(s.id,s.title,{duration:s.duration,description:"private fixture text"}));
const catalog:Catalog={stories,playlists:[],source:"reference-catalog",lastSync:null,channel:{source:"user-provided",title:"",description:"",views:null,videos:null,subscribers:null,fetchedAt:""}};
it("limits globally serialized data and keeps the ordered queue across pages",()=>{
 expect(shellCatalog(catalog).stories.length).toBeLessThanOrEqual(9);
 expect(routeCatalog(catalog,"settings").stories).toHaveLength(0);
 expect(routeCatalog(catalog,"home").stories.length).toBeLessThan(stories.length);
 const first=searchPage(stories,{}),next=searchPage(stories,{},2);
 expect(first.stories).toHaveLength(24);
 expect(next.stories[0].id).toBe(first.queue[24]);
 expect(first.stories.every(s=>!s.description)).toBe(true);
 expect(searchPage(stories,{status:"favorites"},1,24,undefined,[stories[5].id]).queue).toEqual([stories[5].id]);
});
