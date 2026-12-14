import { connectDB } from "./db";
import { CHANNEL_ID, normalizeStory } from "./editorial";
import { parseDuration } from "./utils";
import { PlaylistModel, RateLimitModel, SettingsModel, StoryModel, SyncLogModel } from "./models";
import { HttpError } from "./errors";
import type { Channel, OfficialPlaylist } from "./types";

interface Video {
  liveStreamingDetails?: { scheduledStartTime?: string; actualStartTime?: string };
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
  contentDetails: { relatedPlaylists: { uploads: string } };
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
  const day = new Date().toISOString().slice(0, 10);
  const quota = await RateLimitModel.findOneAndUpdate(
    { key: `youtube:${day}` },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(Date.now() + 2 * 86400000) } },
    { upsert: true, returnDocument: "after" },
  );
  if (quota.count > Number(process.env.YOUTUBE_DAILY_REQUEST_LIMIT || 8000))
    throw new HttpError(429, "The configured daily YouTube request budget has been reached.");
  const url = new URL(`https://www.googleapis.com/youtube/v3/${resource}`);
  Object.entries(params).forEach(([k, v]) =>
    url.searchParams.set(k, v),
  );
  const response = await fetch(url, { headers: { "X-Goog-Api-Key": process.env.YOUTUBE_API_KEY }, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(20000) });
  if (!response.ok) {
    if (response.status === 403)
      throw new HttpError(
        429,
        "YouTube denied this request. Check the API key restrictions and remaining quota.",
      );
    throw new HttpError(response.status === 404 ? 404 : 502, "YouTube could not complete this request.");
  }
  return response.json();
}
async function allPages<T>(resource: string, params: Record<string, string>) {
  const items: T[] = [];
  let pageToken: string | undefined;
  do {
    const page = await youtube<T>(resource, {
      ...params,
      maxResults: "50",
      ...(pageToken ? { pageToken } : {}),
    });
    items.push(...page.items);
    pageToken = page.nextPageToken;
  } while (pageToken);
  return items;
}
// YouTube may not expose a channel's generated Shorts playlist. Its absence
// should not prevent the main uploads playlist from synchronizing.
async function getShortIds(channelId: string) {
  try {
    const items = await allPages<PlaylistItem>("playlistItems", {
      part: "contentDetails",
      playlistId: "UUSH" + channelId.slice(2),
    });
    return items.length ? new Set(items.map((item) => item.contentDetails.videoId)) : null;
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) return null;
    throw error;
  }
}
function uploadStory(v: Video, shortIds: Set<string> | null) {
  return normalizeStory(v.id, v.snippet.title, {
    broadcast: v.snippet.liveBroadcastContent === "none" ? undefined : v.snippet.liveBroadcastContent,
    scheduledAt: v.liveStreamingDetails?.scheduledStartTime,
    startedAt: v.liveStreamingDetails?.actualStartTime,
    isShort: v.snippet.thumbnails.shortsAspectRatio ? true : shortIds?.has(v.id),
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

async function saveUploads(videos: Video[], shortIds: Set<string> | null) {
  const updates = videos
    .filter((v) => v.snippet.channelId === CHANNEL_ID && v.status.privacyStatus === "public")
    .map((v) => {
      const { thumbnail: _thumbnail, ...story } = uploadStory(v, shortIds);
      return {
        updateOne: {
          filter: { id: v.id },
          update: { $set: { slug: story.slug, youtube: story, fetchedAt: new Date(), available: true } },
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
  const now = Date.now();
  const lock = await SettingsModel.findOneAndUpdate(
    { key: "releaseCheck", "value.next": { $lte: now } },
    { $set: { value: { next: now + 300000 } } },
    { returnDocument: "after" },
  );
  if (!lock) {
    const inserted = await SettingsModel.updateOne(
      { key: "releaseCheck" },
      { $setOnInsert: { value: { next: now + 300000 } } },
      { upsert: true },
    );
    if (!inserted.upsertedCount) return;
  }
  const page = await youtube<PlaylistItem>("playlistItems", {
    part: "contentDetails",
    playlistId: "UU" + CHANNEL_ID.slice(2),
    maxResults: "50",
  });
  const ids = page.items.map((item) => item.contentDetails.videoId);
  if (!ids.length) return;
  const [videos, shorts] = await Promise.all([
    youtube<Video>("videos", {
      part: "snippet,contentDetails,statistics,status,liveStreamingDetails",
      id: ids.join(","),
    }),
    youtube<PlaylistItem>("playlistItems", {
      part: "contentDetails",
      playlistId: "UUSH" + CHANNEL_ID.slice(2),
      maxResults: "50",
    }).catch((error) => {
      if (error instanceof HttpError && error.status === 404) return null;
      throw error;
    }),
  ]);
  const shortIds = shorts?.items.length ? new Set(shorts.items.map((i) => i.contentDetails.videoId)) : null;
  await saveUploads(videos.items, shortIds);
}
export async function syncYouTube(mode: "full" | "incremental" = "full") {
  if (!process.env.YOUTUBE_API_KEY)
    throw new HttpError(503, "Add YOUTUBE_API_KEY to enable synchronization.");
  await connectDB();
  const lock = await SettingsModel.findOneAndUpdate(
    {
      key: "syncLock",
      $or: [{ "value.expiresAt": { $lt: Date.now() } }, { "value.expiresAt": { $exists: false } }],
    },
    { $set: { value: { expiresAt: Date.now() + 300000 } } },
    { returnDocument: "after" },
  );
  if (!lock) {
    try {
      await SettingsModel.create({ key: "syncLock", value: { expiresAt: Date.now() + 300000 } });
    } catch {
      throw new HttpError(409, "A synchronization is already running. Please wait for it to finish.");
    }
  }
  const log = await SyncLogModel.create({
    status: "running",
    startedAt: new Date(),
    videos: 0,
    playlists: 0,
    apiCalls: 0,
  });
  let total = 0;
  try {
    const result = await youtube<ChannelRecord>("channels", {
      part: "snippet,contentDetails,statistics",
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
    await SettingsModel.updateOne({ key: "channel" }, { value: channelData }, { upsert: true });
    const shortIds = await getShortIds(channel.id);
    const seen = new Set<string>();
    let pageToken: string | undefined;
    let pages = 0;
    do {
      const page = await youtube<PlaylistItem>("playlistItems", {
        part: "contentDetails",
        playlistId: channel.contentDetails.relatedPlaylists.uploads,
        maxResults: "50",
        ...(pageToken ? { pageToken } : {}),
      });
      const ids = page.items.map((i) => i.contentDetails.videoId);
      if (ids.length) {
        const videos = await youtube<Video>("videos", {
          part: "snippet,contentDetails,statistics,status,liveStreamingDetails",
          id: ids.join(","),
        });
        const saved = await saveUploads(videos.items, shortIds);
        for (const id of saved) seen.add(id);
        total += saved.length;
      }
      pageToken = page.nextPageToken;
      pages++;
      if (mode === "incremental" && pages >= 3) break;
    } while (pageToken);
    if (mode === "full")
      await StoryModel.updateMany(
        { id: { $nin: [...seen] } },
        { $set: { available: false }, $unset: { youtube: "" } },
      );
    const lists = await allPages<PlaylistRecord>("playlists", {
      part: "snippet,contentDetails",
      channelId: CHANNEL_ID,
    });
    for (const list of lists) {
      const entries = await allPages<PlaylistItem>("playlistItems", {
        part: "contentDetails",
        playlistId: list.id,
      });
      const data: Omit<OfficialPlaylist, "thumbnail"> = {
        id: list.id,
        title: list.snippet.title,
        description: list.snippet.description,

        count: list.contentDetails.itemCount,
        videoIds: entries.map((i) => i.contentDetails.videoId),
      };
      await PlaylistModel.updateOne({ id: list.id }, { data, fetchedAt: new Date() }, { upsert: true });
    }
    await PlaylistModel.deleteMany({ id: { $nin: lists.map((l) => l.id) } });
    await StoryModel.deleteMany({ fetchedAt: { $lt: new Date(Date.now() - 30 * 86400000) } });
    const stamp = new Date().toISOString();
    await SettingsModel.updateOne({ key: "lastSync" }, { value: stamp }, { upsert: true });
    await log.updateOne({
      status: "success",
      finishedAt: new Date(),
      videos: total,
      playlists: lists.length,
      message: `${mode} synchronization completed`,
    });
    return { videos: total, playlists: lists.length, lastSync: stamp };
  } catch (error) {
    await log.updateOne({
      status: "error",
      finishedAt: new Date(),
      videos: total,
      message:
        error instanceof HttpError ? error.message : "Synchronization failed. Check server configuration.",
    });
    throw error;
  } finally {
    await SettingsModel.updateOne({ key: "syncLock" }, { value: { expiresAt: 0 } });
  }
}
