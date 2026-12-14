import type {Catalog,Story} from "./types";
import {rankedUploads} from "./discovery";
export const editorialPicks = [
  "uxHB-fEZqFg",
  "fxDFk6qKsHs",
  "cMy63zEbB_s",
  "zCbrDypevJI",
  "mad5Uf4dels",
  "uPygFIzXCAc",
  "DVH9CUuioTY",
  "C0JLHgiUXVs",
];
export function latestStories(stories: Story[]) {
  return stories
    .filter(s => s.format === "story" ||
      (s.format === "other" && (s.episode || /\bEP(?:isode)?\s*\d+\b/i.test(s.officialTitle))))
    .filter(s => Number.isFinite(Date.parse(s.publishedAt)))
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
    .slice(0, 8);
}

export function shelfStories(c:Catalog, now = Date.now()){
  // Filter future releases once on the server so hydration uses the same selection.
  const stories = c.stories.filter(s => !(Date.parse(s.publishedAt) > now));
  const saved=new Set<Story>([
    ...stories.slice(0,1), ...stories.filter(s => editorialPicks.includes(s.id)),
    ...latestStories(stories),
    ...rankedUploads(stories,"views").slice(0,8),...rankedUploads(stories,"likes").slice(0,4),
    ...stories.filter(s=>/GMT\s*Originals/i.test(s.officialTitle)).slice(0,4),
    ...stories.filter(s=>/\bspecial\b/i.test(s.officialTitle)).slice(0,4)
  ]);
  return stories.filter(s=>saved.has(s));
}
