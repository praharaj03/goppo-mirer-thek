import type { Story } from "./types";
export interface StoryFilters { q?: string; genre?: string; author?: string; artist?: string; character?: string; series?: string; year?: string; format?: string; duration?: string; sort?: string; episode?: string; minViews?: string; minLikes?: string; status?: string }
export const aliases: Record<string, string[]> = {
  taranath: ["তারানাথ", "taranath", "taranather"], sherlock: ["শার্লক", "sherlock", "holmes"], byomkesh: ["ব্যোমকেশ", "byomkesh", "chiriyakhana"], aranyak: ["আরণ্যক", "aranyak"], tagore: ["রবীন্দ্রনাথ", "rabindranath", "tagore"], parineeta: ["পরিণীতা", "parineeta"]
};
export function searchTerms(query: string) {
  const q = query.trim().toLocaleLowerCase().normalize("NFC");
  if (!q) return [];
  for (const group of Object.values(aliases)) if (group.some(term => q.includes(term))) return [...group, q];
  return [q];
}
export function filterStories(stories: Story[], f: StoryFilters) {
  const terms = searchTerms(f.q || "");
  const filtered = stories.filter(s => {
    const text = [s.title, s.titleBn, s.officialTitle, s.author, s.character, s.series, ...s.artists, ...s.genres].join(" ").toLowerCase().normalize("NFC");
    if (terms.length && !terms.some(t => text.includes(t))) return false;
    if (f.genre && !s.genres.includes(f.genre)) return false;
    if (f.author && s.author !== f.author) return false;
    if (f.artist && !s.artists.includes(f.artist)) return false;
    if (f.character && s.character !== f.character) return false;
    if (f.series && s.series !== f.series) return false;
    if (f.year && !s.publishedAt.startsWith(f.year)) return false;
    if (f.format && s.format !== f.format) return false;
    if (f.episode && s.episode !== Number(f.episode)) return false;
    if (f.minViews && (s.views === null || s.views < Number(f.minViews))) return false;
    if (f.minLikes && (s.likes === null || s.likes < Number(f.minLikes))) return false;
    if(f.duration&&s.duration<=0)return false;
    if (f.duration === "short" && s.duration >= 1800) return false;
    if (f.duration === "medium" && (s.duration < 1800 || s.duration >= 3600)) return false;
    if (f.duration === "long" && (s.duration < 3600 || s.duration >= 7200)) return false;
    if (f.duration === "epic" && s.duration < 7200) return false;
    return true;
  });
  return filtered.sort((a,b) => {
    switch (f.sort) {
      case "oldest": return a.publishedAt.localeCompare(b.publishedAt);
      case "views": return (b.views ?? -1) - (a.views ?? -1);
      case "likes": return (b.likes ?? -1) - (a.likes ?? -1);
      case "comments": return (b.comments ?? -1) - (a.comments ?? -1);
      case "az": return a.title.localeCompare(b.title);
      case "shortest": return a.duration - b.duration;
      case "longest": return b.duration - a.duration;
      default: return b.publishedAt.localeCompare(a.publishedAt);
    }
  });
}
