import {it,expect} from "vitest";
import {findStories} from "@/lib/finder";
import {universe} from "@/lib/universe";
import {normalizeStory} from "@/lib/editorial";
import {recommend} from "@/lib/recommend";
import {cosine} from "@/lib/embeddings";
const a=normalizeStory("cMy63zEbB_s","Taranath",{duration:3475});
const b=normalizeStory("uxHB-fEZqFg","Chiriyakhana",{duration:11051});
const c=normalizeStory("A5YgdQUtBoE","Taranath",{duration:4112});
const stories=[a,b,c];
it.each(["এমন একটা ভৌতিক গল্প বলো যেটা এক ঘণ্টার মধ্যে শেষ হবে।","voutik golpo under 60 minutes","Taranth under ৬০ minutes"])("handles %s",q=>expect(findStories(stories,q).map(r=>r.id)).toEqual([a.id]));
it("respects provenance and duration",()=>{
 expect(findStories(stories,"Byomkesh er best detective golpo")[0].id).toBe(b.id);
 expect(findStories(stories,"Feluda stories under 90 minutes")).toEqual([]);
 expect(findStories(stories,"similar to my last listened story",{},a)[0].id).toBe(c.id);
 expect(universe(stories).find(n=>n.name===a.character)?.ids).toEqual([a.id,c.id]);
 expect(cosine([1,0],[1,0])).toBe(1);
});
it("excludes finished stories and gives a reason",()=>{
 const result=recommend(stories,{completed:[a.id],ids:[a.id],interests:[],artists:[],authors:[],saved:[],minutes:0,series:[]});
 expect(result[0].story.id).toBe(c.id);
 expect(result[0].reasons[0]).toContain(a.title);
});
