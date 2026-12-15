import { SettingsModel } from "./models";
import { connectDB } from "./db";
import { CHANNEL_ID } from "./editorial";
import type { Release } from "./releases";
import type { youtube } from "./youtube";
interface Item {
  id: string;
  snippet: { channelId: string; title: string; publishedAt: string; liveBroadcastContent: string };
  status: { privacyStatus: string };
  liveStreamingDetails?: { scheduledStartTime?: string; actualStartTime?: string };
}
export interface ChannelEvent extends Release {
  videoId: string;
  scheduled?: string;
}
export function classify(v: Item, short: boolean): ChannelEvent | null {
  if (v.snippet.channelId !== CHANNEL_ID || v.status.privacyStatus !== "public" || !/^[-\w]{11}$/.test(v.id))
    return null;
  const status = v.snippet.liveBroadcastContent;
  const live = status === "live" || status === "upcoming" || !!v.liveStreamingDetails?.actualStartTime;
  if (!live && !short) return null;
  const kind = live ? "live" : "shorts",
    time = Date.parse(v.snippet.publishedAt);
  if (!Number.isFinite(time)) return null;
  return {
    videoId: v.id,
    key: kind + ":" + v.id,
    title: v.snippet.title,
    time,
    kind,
    scheduled: v.liveStreamingDetails?.scheduledStartTime,
    href: "/" + kind + "#" + v.id,
    label:
      status === "upcoming"
        ? "Upcoming broadcast"
        : status === "live"
          ? "Live now"
          : live
            ? "Broadcast replay"
            : "New Short",
  };
}
export async function syncChannelEvents(api: typeof youtube, check: () => Promise<void>) {
  if (process.env.GMT_CHANNEL_EXTRAS !== "true") return;
  const events = new Map<string, ChannelEvent>();
  for (const [prefix, short] of [
    ["UUSH", true],
    ["UULV", false],
    ["UU", false],
  ] as const) {
    const page = await api<{ contentDetails: { videoId: string } }>("playlistItems", {
      part: "contentDetails",
      playlistId: prefix + CHANNEL_ID.slice(2),
      maxResults: "50",
    });
    const ids = new Set(page.items.map((i) => i.contentDetails.videoId));
    if (!ids.size) continue;
    const videos = await api<Item>("videos", {
      part: "snippet,status,liveStreamingDetails",
      id: [...ids].join(","),
    });
    for (const video of videos.items) {
      const event = classify(video, short);
      if (event && ids.has(video.id)) events.set(video.id, event);
    }
  }
  await check();
  await SettingsModel.updateOne(
    { key: "channelEvents" },
    {
      value: [...events.values()].sort((a, b) => b.time - a.time),
      expiresAt: new Date(Date.now() + 29 * 86400000),
    },
    { upsert: true },
  );
}
export async function channelEvents(since?: string): Promise<ChannelEvent[]> {
  if (process.env.GMT_CHANNEL_EXTRAS !== "true" || !process.env.MONGODB_URI) return [];
  await connectDB();
  const row = await SettingsModel.findOne({ key: "channelEvents", expiresAt: { $gt: new Date() } }).lean();
  return (row?.value || []).filter(
    (item: ChannelEvent) => !since || (item.time > Date.parse(since) && item.time <= Date.now()),
  );
}
