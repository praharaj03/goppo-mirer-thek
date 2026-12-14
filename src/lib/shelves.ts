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
export function shelfStories(c:Catalog){
  const {stories}=c;
  const saved=new Set<Story>([
    ...stories.slice(0,1),...stories.filter(s=>[...editorialPicks,c.homepage?.featuredVideoId,"A5YgdQUtBoE"].includes(s.id)),
    ...stories.filter(s=>s.featured).slice(0,1),...rankedUploads(stories,"latest").slice(0,8),
    ...rankedUploads(stories,"views").slice(0,8),...rankedUploads(stories,"likes").slice(0,4),
    ...stories.filter(s=>/GMT\s*Originals/i.test(s.officialTitle)).slice(0,4),
    ...stories.filter(s=>/\bspecial\b/i.test(s.officialTitle)).slice(0,4)
  ]);
  return stories.filter(s=>saved.has(s));
}
