import { XMLParser } from "fast-xml-parser";
import { CHANNEL_ID, normalizeStory } from "./editorial";
import type { Story } from "./types";

type FeedEntry = {
  "yt:videoId": string;
  "yt:channelId": string;
  title: string;
  published: string;
  link?: { "@_rel"?: string; "@_href"?: string }[];
  "media:group"?: { "media:community"?: { "media:statistics"?: { "@_views"?: string } } };
};

export function mergeFeed(stories: Story[], xml: string): Story[] {
  const parser = new XMLParser({
    ignoreAttributes: false,
    parseTagValue: false,
    processEntities: false,
    isArray: (_, path) => path === "feed.entry" || path === "feed.entry.link",
  });
  const entries: FeedEntry[] = parser.parse(xml)?.feed?.entry || [];
  const records = new Map(stories.map((story) => [story.id, story]));
  for (const entry of entries) {
    const id = entry["yt:videoId"];
    if (
      entry["yt:channelId"] !== CHANNEL_ID ||
      !/^[\w-]{11}$/.test(id) ||
      !entry.title ||
      !Number.isFinite(Date.parse(entry.published))
    )
      continue;
    const raw = entry["media:group"]?.["media:community"]?.["media:statistics"]?.["@_views"];
    const views = raw && /^\d+$/.test(raw) ? Number(raw) : null;
    const title = entry.title.replaceAll("&amp;", "&").replaceAll("&quot;", '"').replaceAll("&apos;", "'");
    const original = records.get(id) || normalizeStory(id, title);
    const url = entry.link?.find((link) => link["@_rel"] === "alternate")?.["@_href"];
    const isShort =
      url === "https://www.youtube.com/shorts/" + id
        ? true
        : url === "https://www.youtube.com/watch?v=" + id
        ? false
        : original.isShort;
    records.set(id, {
      ...original,
      isShort,
      views,
      publishedAt: new Date(entry.published).toISOString(),
      fromFeed: true,
    });
  }
  return [...records.values()];
}

// The public Atom feed covers only the latest uploads. Never use its order as an all-time ranking.
export async function withRecentUploads(stories: Story[]) {
  try {
    const response = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(4000),
    });
    if (response.ok) return mergeFeed(stories, await response.text());
  } catch {
    // The local library remains usable offline.
  }
  return stories;
}
