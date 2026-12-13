import { describe,it,expect } from "vitest";
import reference from "../src/data/catalog.json";
describe("reference catalog integrity",()=>{
 it("contains only unique, valid real video references and known positive durations",()=>{expect(reference.stories).toHaveLength(90);expect(new Set(reference.stories.map(s=>s.id)).size).toBe(reference.stories.length);for(const s of reference.stories){expect(s.id).toMatch(/^[\w-]{11}$/);expect(s.duration).toBeGreaterThan(0);expect(s.source).toMatch(/^https:\/\//);}});
 it("keeps production labels out of artist credits and does not invent statistics",()=>{for(const story of reference.stories){expect(story.artists).not.toContain("GMT Originals");expect(story.artists).not.toContain("Part 1");expect(story).not.toHaveProperty("views");expect(story).not.toHaveProperty("likes");expect(story).not.toHaveProperty("comments");}});
});
