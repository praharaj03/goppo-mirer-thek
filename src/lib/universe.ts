import type { Story } from "./types";
import { storyAuthors } from "./people";
export type Entity = { name: string; kind: string; key: string; ids: string[] };
export function universe(stories: Story[]) {
  const index = new Map<string, Entity>();
  const timeline = stories
    .filter((s) => s.format !== "trailer" && s.format !== "announcement")
    .sort((a, b) => (a.publishedAt || "z").localeCompare(b.publishedAt || "z"));
  for (const s of timeline) {
    function add(kind: string, name?: string, key = name) {
      if (!name) return;
      const id = kind + "-" + key;
      const entry = index.get(id) ?? { key: id, kind, name, ids: [] as string[] };
      if (!entry.ids.includes(s.id)) entry.ids.push(s.id);
      index.set(id, entry);
    }
    add("Story", s.title, s.id);
    for (const author of storyAuthors(s)) add("Author", author);
    for (const artist of s.artists) add("Voice artist", artist);
    for (const genre of s.genres) add("Genre", genre);
    add("Series", s.series);
    add("Character", s.character);
    if (s.editorialSource) add("Work", s.work);
  }
  return [...index.values()].sort((a, b) => a.name.localeCompare(b.name));
}
