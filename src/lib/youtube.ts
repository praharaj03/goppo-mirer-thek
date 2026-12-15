import { syncChannelEvents } from "./channel-events";
import { acquireLease } from "./lease";
import { AsyncLocalStorage } from "node:async_hooks";
const usage = new AsyncLocalStorage<{ calls: number }>();
import { connectDB } from "./db";
import { CHANNEL_ID, VIDEO_PLAYLIST_ID, normalizeStory } from "./editorial";
import { parseDuration } from "./utils";
import { PlaylistModel, RateLimitModel, SettingsModel, StoryModel, SyncLogModel } from "./models";
import { HttpError } from "./errors";
import type { Channel, OfficialPlaylist } from "./types";

interface Video {
  id: string;
  snippet: {
    liveBroadcastContent?: "none" | "live" | "upcoming";
    title: string;
    description: string;
    publishedAt: string;
    channelId: string;
    thumbnails: Record<string, { url: string }>;
  };
  contentDetails: { duration: string };
  statistics: { viewCount?: string; likeCount?: string; commentCount?: string };
  status: { embeddable: boolean; privacyStatus: string };
}
interface PlaylistItem {
  contentDetails: { videoId: string };
}
interface YouTubeResponse<T> {
  items: T[];
  nextPageToken?: string;
}
interface ChannelRecord {
  id: string;
  snippet: { title: string; description: string; thumbnails: Record<string, { url: string }> };
  statistics: {
    subscriberCount?: string;
    hiddenSubscriberCount?: boolean;
    viewCount?: string;
    videoCount?: string;
  };
}
interface PlaylistRecord {
  id: string;
  snippet: { title: string; description: string; thumbnails: Record<string, { url: string }> };
  contentDetails: { itemCount: number };
}
const metric = (s: string | undefined) => (s == null ? null : Number(s));
export async function youtube<T>(
  resource: string,
  params: Record<string, string>,
): Promise<YouTubeResponse<T>> {
  if (!process.env.YOUTUBE_API_KEY)
    throw new HttpError(503, "YouTube synchronization needs YOUTUBE_API_KEY.");
  await connectDB();
  for (let attempt = 0; ; attempt++) {
    if (attempt)
      await new Promise((resolve) => setTimeout(resolve, 300 * 2 ** (attempt - 1) + Math.random() * 150));
    const day = new Date().toISOString().slice(0, 10);
    const quota = await RateLimitModel.findOneAndUpdate(
      { key: `youtube:${day}` },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(Date.now() + 2 * 86400000) } },
      { upsert: true, returnDocument: "after" },
    );
    if (quota.count > Number(process.env.YOUTUBE_DAILY_REQUEST_LIMIT || 8000))
      throw new HttpError(429, "The configured daily YouTube request budget has been reached.");
    const url = new URL(`https://www.googleapis.com/youtube/v3/${resource}`);
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
    const job = usage.getStore();
    if (job) job.calls++;
    let response: Response;
    try {
      response = await fetch(url, {
        headers: { "X-Goog-Api-Key": process.env.YOUTUBE_API_KEY },
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      });
    } catch {
      if (attempt < 2) continue;
      throw new HttpError(502, "YouTube did not respond.");
    }
    if (!response.ok) {
      if (attempt < 2 && (response.status === 429 || response.status >= 500)) continue;
      if (response.status === 403)
        throw new HttpError(
          429,
          "YouTube denied this request. Check the API key restrictions and remaining quota.",
        );
      throw new HttpError(response.status === 404 ? 404 : 502, "YouTube could not complete this request.");
    }
    const body = await response.json();
    if (!Array.isArray(body.items)) throw new HttpError(502, "Incomplete YouTube response.");
    return body;
  }
}
async function allPages<T>(resource: string, params: Record<string, string>, limit = Infinity) {
  const items: T[] = [];
  const tokens = new Set<string>();
  let pageToken: string | undefined;
  do {
    const page = await youtube<T>(resource, {
      ...params,
      maxResults: "50",
      ...(pageToken ? { pageToken } : {}),
    });
    items.push(...page.items);
    pageToken = page.nextPageToken;
    if (pageToken && tokens.has(pageToken)) throw new HttpError(502, "Repeated playlist page.");
    if (pageToken) tokens.add(pageToken);
  } while (pageToken && items.length < limit);
  return items;
}
export async function videoPlaylistIds(limit = Infinity) {
  const items = await allPages<PlaylistItem>(
    "playlistItems",
    {
      part: "contentDetails",
      playlistId: VIDEO_PLAYLIST_ID,
    },
    limit,
  );
  if (!items.length || items.some((item) => !/^[-\w]{11}$/.test(item.contentDetails?.videoId)))
    throw new HttpError(502, "The video playlist is unavailable.");
  return [...new Set(items.map((item) => item.contentDetails.videoId))];
}
function uploadStory(v: Video) {
  return normalizeStory(v.id, v.snippet.title, {
    description: v.snippet.description,
    publishedAt: v.snippet.publishedAt,
    duration: parseDuration(v.contentDetails.duration),

    views: metric(v.statistics.viewCount),
    likes: metric(v.statistics.likeCount),
    comments: metric(v.statistics.commentCount),
    embeddable: v.status.embeddable,
    fetchedAt: new Date().toISOString(),
  });
}

async function saveUploads(ids: string[], checkLease: () => Promise<void>) {
  const { items: videos } = await youtube<Video>("videos", {
    part: "snippet,contentDetails,statistics,status",
    id: ids.join(","),
  });
  await checkLease();
  const updates = videos
    .filter(
      (v) =>
        ids.includes(v.id) &&
        v.snippet.channelId === CHANNEL_ID &&
        v.status.privacyStatus === "public" &&
        (!v.snippet.liveBroadcastContent || v.snippet.liveBroadcastContent === "none"),
    )
    .map((v) => {
      const { thumbnail: _thumbnail, ...story } = uploadStory(v);
      return {
        updateOne: {
          filter: { id: v.id },
          update: {
            $set: {
              slug: story.slug,
              videoPlaylist: VIDEO_PLAYLIST_ID,
              youtube: story,
              expiresAt: new Date(Date.now() + 29 * 86400000),
              fetchedAt: new Date(),
              available: true,
            },
          },
          upsert: true,
        },
      };
    });
  if (updates.length) await StoryModel.bulkWrite(updates);
  return updates.map((op) => op.updateOne.filter.id);
}

// The lease is shared across visitors and server processes. The daily full
// archive sync still reconciles older uploads, deletions and playlists.
export async function refreshReleases() {
  if (!process.env.YOUTUBE_API_KEY || !process.env.MONGODB_URI) return;
  await connectDB();
  const lease = await acquireLease(true);
  if (!lease) return;
  try {
    const page = await youtube<PlaylistItem>("playlistItems", {
      part: "contentDetails",
      playlistId: VIDEO_PLAYLIST_ID,
      maxResults: "50",
    });
    const ids = page.items.map((item) => item.contentDetails.videoId);
    if (!ids.length) return;
    await saveUploads(ids, lease.check);
    await SettingsModel.updateOne(
      { key: "lastReleaseCheck" },
      { value: new Date().toISOString() },
      { upsert: true },
    );
  } finally {
    await lease.release();
  }
}
export async function syncYouTube(mode: "full" | "incremental" = "full") {
  if (!process.env.YOUTUBE_API_KEY)
    throw new HttpError(503, "Add YOUTUBE_API_KEY to enable synchronization.");
  await connectDB();
  const lease = await acquireLease();
  if (!lease) throw new HttpError(409, "A synchronization is already running.");
  const job = { calls: 0 };
  return usage.run(job, async () => {
    try {
      const log = await SyncLogModel.create({
        mode,
        status: "running",
        startedAt: new Date(),
        videos: 0,
        playlists: 0,
        apiCalls: 0,
      });
      let total = 0;
      try {
        const result = await youtube<ChannelRecord>("channels", {
          part: "snippet,statistics",
          ...(process.env.YOUTUBE_CHANNEL_HANDLE
            ? { forHandle: process.env.YOUTUBE_CHANNEL_HANDLE }
            : { id: CHANNEL_ID }),
        });
        const channel = result.items[0];
        if (!channel) throw new HttpError(404, "The configured channel could not be found.");
        if (channel.id !== CHANNEL_ID)
          throw new HttpError(
            400,
            "The configured handle does not resolve to the approved Mir Afsar Ali channel.",
          );
        const channelData: Channel = {
          title: channel.snippet.title,
          description: channel.snippet.description,
          subscribers: channel.statistics.hiddenSubscriberCount
            ? null
            : metric(channel.statistics.subscriberCount),
          views: metric(channel.statistics.viewCount),
          videos: metric(channel.statistics.videoCount),

          fetchedAt: new Date().toISOString(),
          source: "youtube-api",
        };
        await lease.check();
        await SettingsModel.updateOne(
          { key: "channel" },
          { value: channelData, expiresAt: new Date(Date.now() + 29 * 86400000) },
          { upsert: true },
        );
        const videoIds = await videoPlaylistIds(mode === "full" ? Infinity : 150);
        const requested = mode === "full" ? videoIds : videoIds.slice(0, 150);
        const seen = new Set<string>();
        for (let offset = 0; offset < requested.length; offset += 50) {
          const ids = requested.slice(offset, offset + 50);
          const saved = await saveUploads(ids, lease.check);
          for (const id of saved) seen.add(id);
          total = seen.size;
          await log.updateOne({ videos: total, apiCalls: job.calls });
        }
        if (!total) throw new HttpError(502, "No public uploads returned. Reconciliation skipped.");
        await lease.check();
        if (mode === "full")
          await StoryModel.updateMany(
            { id: { $nin: [...seen] } },
            { $set: { available: false }, $unset: { youtube: "" } },
          );
        else {
          const missing = requested.filter((id) => !seen.has(id));
          if (missing.length)
            await StoryModel.updateMany(
              { id: { $in: missing } },
              { $set: { available: false }, $unset: { youtube: "" } },
            );
        }
        const savedLists: string[] = [];
        if (mode === "full") {
          const allowed = new Set(videoIds);
          for (const id of requested) if (!seen.has(id)) allowed.delete(id);
          const lists = await allPages<PlaylistRecord>("playlists", {
            part: "snippet,contentDetails",
            channelId: CHANNEL_ID,
          });
          for (const list of lists) {
            const entries = await allPages<PlaylistItem>("playlistItems", {
              part: "contentDetails",
              playlistId: list.id,
            });
            const videoIds = entries.map((i) => i.contentDetails.videoId).filter((id) => allowed.has(id));
            if (!videoIds.length) continue;
            const data: Omit<OfficialPlaylist, "thumbnail"> = {
              id: list.id,
              title: list.snippet.title,
              description: list.snippet.description,

              count: videoIds.length,
              videoIds,
            };
            await lease.check();
            savedLists.push(list.id);
            await log.updateOne({ playlists: savedLists.length, apiCalls: job.calls });
            await PlaylistModel.updateOne(
              { id: list.id },
              { data, fetchedAt: new Date(), expiresAt: new Date(Date.now() + 29 * 86400000) },
              { upsert: true },
            );
          }
          await lease.check();
          await PlaylistModel.deleteMany({ id: { $nin: savedLists } });
        }
        await lease.check();
        await StoryModel.deleteMany({ fetchedAt: { $lt: new Date(Date.now() - 30 * 86400000) } });
        await syncChannelEvents(youtube, lease.check);
        await lease.check();
        const stamp = new Date().toISOString();
        for (const key of [
          "lastSync",
          "lastSuccessfulSync",
          mode === "full" ? "lastFullSync" : "lastIncrementalSync",
        ])
          await SettingsModel.updateOne({ key }, { value: stamp }, { upsert: true });
        await log.updateOne({
          status: "success",
          apiCalls: job.calls,
          finishedAt: new Date(),
          videos: total,
          playlists: savedLists.length,
          message: `${mode} synchronization completed`,
        });
        return { videos: total, playlists: savedLists.length, lastSync: stamp };
      } catch (error) {
        await log.updateOne({
          status: "error",
          apiCalls: job.calls,
          finishedAt: new Date(),
          videos: total,
          message:
            error instanceof HttpError
              ? error.message
              : "Synchronization failed. Check server configuration.",
        });
        const url = process.env.GMT_SYNC_ALERT_URL;
        if (url?.startsWith("https://"))
          await fetch(url, {
            method: "POST",
            redirect: "error",
            signal: AbortSignal.timeout(4000),
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ event: "sync.failed", mode, time: new Date().toISOString() }),
          }).catch(() => {});
        throw error;
      }
    } finally {
      await lease.release();
    }
  });
}
