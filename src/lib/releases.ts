import type { Catalog, LibraryData } from "./types";

export interface Release {
  kind?: "shorts" | "live";
  authors?: string[];
  artists?: string[];
  series?: string;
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
      authors: story.authors || [story.author],
      artists: story.artists,
      series: story.series,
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
      key: "announcements:" + item.slug,
      title: item.name,
      time,
      href: "/#" + encodeURIComponent(item.slug),
      label: "Announcement",
    });
  }
  return events.sort((a, b) => b.time - a.time);
}

export const defaults = {
  stories: true,
  announcements: true,
  followedOnly: false,
  shorts: false,
  live: false,
};
export function matchingReleases(events: Release[], data: LibraryData) {
  if (!data.notifications || !data.lastSeen) return [];
  const options = data.alerts || defaults,
    seen = new Set<string>();
  return events.filter((e) => {
    if (!(e.time > Date.parse(data.lastSeen!)) || seen.has(e.key)) return false;
    seen.add(e.key);
    if (e.kind) return options[e.kind];
    if (e.key.startsWith("announcements:")) return options.announcements;
    return (
      options.stories &&
      (!options.followedOnly ||
        e.authors?.some((a) => data.savedAuthors.includes(a)) ||
        e.artists?.some((a) => data.savedArtists.includes(a)) ||
        (!!e.series && data.followedSeries?.includes(e.series)))
    );
  });
}
