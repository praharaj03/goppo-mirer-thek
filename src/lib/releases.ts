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
    const live = story.broadcast === "live";
    const time = Date.parse(live && story.startedAt ? story.startedAt : story.publishedAt);
    if (!(time > start && time <= now)) continue;
    events.push({
      key: (live ? "live:" : "video:") + story.id,
      title: story.title,
      href: "/story/" + encodeURIComponent(story.slug),
      label: live ? "Live now" : story.broadcast === "upcoming" ? "Upcoming premiere" :
        story.isShort ? "New Short" : story.format === "trailer" ? "New trailer" : "New upload",
      time,
    });
  }
  for (const kind of ["posts", "announcements"]) {
    for (const item of catalog.resources?.[kind] || []) {
      const time = Date.parse(item.publishedAt || item.createdAt || "");
      if (!(time > start && time <= now)) continue;
      events.push({
        key: kind + ":" + item.slug, title: item.name, time,
        href: (kind === "posts" ? "/posts#" : "/#") + encodeURIComponent(item.slug),
        label: kind === "posts" ? "Community post" : "Announcement",
      });
    }
  }
  return events.sort((a, b) => b.time - a.time);
}
