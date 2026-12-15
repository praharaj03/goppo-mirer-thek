import { shared } from "./finder";
import { storyAuthors } from "./people";
import type { Story } from "./types";
export interface Preferences {
  ids: string[];
  completed: string[];
  interests: string[];
  authors: string[];
  artists: string[];
  saved: string[];
  minutes: number;
  series: string[];
}
export function recommend(stories: Story[], p: Preferences) {
  const byId = new Map(stories.map((s) => [s.id, s]));
  const completed = new Set(p.completed),
    saved = new Set(p.saved);
  const seeds = [...p.ids.slice(0, 3), ...p.saved.slice(0, 4)]
    .map((id) => byId.get(id))
    .filter((s): s is Story => !!s);
  return stories
    .flatMap((story) => {
      if (completed.has(story.id) || story.format === "trailer" || story.format === "announcement") return [];
      const reasons = [
        ...story.genres.filter((g) => p.interests.includes(g)),
        ...storyAuthors(story).filter((a) => p.authors.includes(a)),
        ...story.artists.filter((a) => p.artists.includes(a)),
      ];
      if (story.series && p.series.includes(story.series)) reasons.push(story.series);
      if (saved.has(story.id)) reasons.push("On your shelf");
      for (const seed of seeds) {
        if (seed.id === story.id) continue;
        const common = shared(story, seed);
        if (common.length) reasons.push(common[0] + " · " + seed.title);
      }
      if (p.minutes && story.duration && story.duration <= p.minutes * 60)
        reasons.push("Within " + p.minutes + " minutes");
      return reasons.length ? [{ story, reasons }] : [];
    })
    .sort((a, b) => b.reasons.length - a.reasons.length)
    .slice(0, 8);
}
