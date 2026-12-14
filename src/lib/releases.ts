import type { Catalog } from "./types";

export interface Release {
  key: string;
  title: string;
  href: string;
  label: string;
  time: number;
}

export function newReleases(catalog: Catalog, since: string | null, now = Date.now()): Release[] {
  if (!since) return [];
  const start = Date.parse(since);
  const events: Release[] = [];
  for (const story of catalog.stories) {
    const time = Date.parse(story.publishedAt);
    if (!(time > start && time <= now)) continue;
    events.push({
      key: "video:" + story.id,
      title: story.title,
      href: "/story/" + encodeURIComponent(story.slug),
      label: story.format === "trailer" ? "New trailer" : "New upload",
      time,
    });
  }
  for (const item of catalog.resources?.announcements || []) {
    const time = Date.parse(item.publishedAt || item.createdAt || "");
    if (!(time > start && time <= now)) continue;
    events.push({
      key: "announcements:" + item.slug, title: item.name, time,
      href: "/#" + encodeURIComponent(item.slug),
      label: "Announcement",
    });
  }
  return events.sort((a, b) => b.time - a.time);
}
