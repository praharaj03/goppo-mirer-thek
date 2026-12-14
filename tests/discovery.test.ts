import { describe,it,expect } from "vitest";
import { filterStories } from "../src/lib/discovery";
import { inferFormat,normalizeStory } from "../src/lib/editorial";
import { parseDuration,slugify } from "../src/lib/utils";
import { librarySchema,editorialSchema,resourceSchema } from "../src/lib/validation";
const stories=[normalizeStory("cMy63zEbB_s","Taranath Tantrik o Panchamundi-r Asan",{duration:3475,publishedAt:"2024-01-01",views:500,likes:null}),normalizeStory("uxHB-fEZqFg","Chiriyakhana",{duration:11051,publishedAt:"2024-02-01",views:900,likes:12}),normalizeStory("zCbrDypevJI","Aranyak Part 1",{duration:11276,publishedAt:"2025-04-05",views:null})];
describe("bilingual story discovery",()=>{
 it.each(["Taranath","তারানাথ","Taranath Tantrik"])("finds the same character for %s",q=>expect(filterStories(stories,{q}).map(s=>s.id)).toEqual(["cMy63zEbB_s"]));
 it("combines genre, duration, author, and year constraints",()=>expect(filterStories(stories,{genre:"horror",duration:"medium",year:"2024",author:"Taradas Bandyopadhyay"})).toHaveLength(1));
 it("never treats an unavailable metric as a real zero or ranking",()=>{expect(filterStories(stories,{minViews:"1"})).toHaveLength(2);expect(filterStories(stories,{minLikes:"1"})).toHaveLength(1);expect(filterStories(stories,{sort:"views"}).at(-1)?.views).toBeNull();});
 it("orders by duration and release date",()=>{expect(filterStories(stories,{sort:"shortest"})[0].id).toBe("cMy63zEbB_s");expect(filterStories(stories,{sort:"latest"})[0].id).toBe("zCbrDypevJI");});
 it("returns no results for an unmatched query",()=>expect(filterStories(stories,{q:"zzzzmissingstory"})).toEqual([]));
});
describe("YouTube metadata normalization",()=>{
 it.each([["PT3H7M56S",11276],["PT38M53S",2333],["PT45S",45],["invalid",0]])("parses %s",(iso,n)=>expect(parseDuration(iso as string)).toBe(n));
 it("preserves missing metrics as null",()=>{const s=normalizeStory("abcdefghijk","A story");expect(s.views).toBeNull();expect(s.likes).toBeNull();expect(s.comments).toBeNull();});
 it.each([["#GMTShorts EP 43","story"],["#GoppoMirerThek Trailer","trailer"],["#GoppoMirerThek EP 51","story"],["Award Winning Stories Full Episode","compilation"],["An unrelated upload","other"]])("distinguishes %s",(title,result)=>expect(inferFormat(title)).toBe(result));
 it("keeps IDs exact while generating safe bilingual slugs",()=>{expect(slugify("তারানাথ: A Story!")).toBe("তারানাথ-a-story");expect(normalizeStory("cMy63zEbB_s","Title").slug).toContain("cMy63zEbB_s");});
});
describe("server validation",()=>{
 it("rejects malformed IDs and missing editorial sources",()=>{expect(editorialSchema.safeParse({videoId:"<script>",source:"javascript:alert(1)",published:true}).success).toBe(false);expect(editorialSchema.safeParse({videoId:"cMy63zEbB_s",published:true}).success).toBe(false);});
 it("rejects impossible listening progress and unsafe playlist visibility",()=>{expect(librarySchema.safeParse({favorites:["bad"],history:[{position:-1}]}).success).toBe(false);});
 it("rejects executable source and portrait URLs even when other fields are valid",()=>{expect(editorialSchema.safeParse({videoId:"cMy63zEbB_s",source:"javascript:alert(1)",published:true}).success).toBe(false);expect(resourceSchema.safeParse({slug:"a-profile",name:"An author",source:"https://example.com/source",image:"data:text/html,test",published:true}).success).toBe(false);expect(editorialSchema.safeParse({videoId:"cMy63zEbB_s",source:"https://www.youtube.com/watch?v=cMy63zEbB_s",published:true}).success).toBe(true);});
});
