import { XMLParser } from "fast-xml-parser";
import type { Story } from "./types";

const show = "6aeff31d36841fe014cea4af";
const feed = "https://feeds.acast.com/public/shows/" + show;
type Item = { description?: string; enclosure?: { "@_url"?: string }; "itunes:duration"?: string };

// GMT Shorts is an audio series. It has its own numbering alongside the main show.
function episodeKey(text: string) {
  const match = text.match(/\b(GMT Shorts|Goppo Mir er Thek) Episode\s*(\d+)\b/i);
  return match && match[1].toLowerCase() + ":" + match[2];
}
export function podcastTracks(xml: string) {
  const channel = new XMLParser({
    ignoreAttributes: false,
    processEntities: false,
    isArray: (_, path) => path === "rss.channel.item",
  }).parse(xml)?.rss?.channel;
  const tracks = new Map<string, { audio: string; duration: number }>();
  if (channel?.title !== "Goppo Mir-er Thek" || channel.link !== "https://www.youtube.com/@realmir")
    return tracks;
  for (const item of (channel.item || []) as Item[]) {
    const key = episodeKey(item.description || "");
    const audio = item.enclosure?.["@_url"];
    const duration = String(item["itunes:duration"] || "")
      .split(":")
      .reduce((a, c) => a * 60 + Number(c), 0);
    if (key && audio?.startsWith("https://sphinx.acast.com/p/open/s/" + show + "/e/") && duration > 0)
      tracks.set(key, { audio, duration });
  }
  return tracks;
}
export async function attachPodcast(stories: Story[]) {
  try {
    const response = await fetch(feed, { next: { revalidate: 300 }, signal: AbortSignal.timeout(5000) });
    if (!response.ok) return stories;
    const tracks = podcastTracks(await response.text());
    return stories.map((s) => {
      if (s.isShort || s.media || !s.duration) return s;
      const key = episodeKey(s.description);
      const track = key && tracks.get(key);
      return track && Math.abs(track.duration - s.duration) < Math.max(60, s.duration * 0.05)
        ? { ...s, media: { audio: track.audio } }
        : s;
    });
  } catch {
    return stories;
  }
}
