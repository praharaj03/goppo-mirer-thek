import { cache } from "react";
import reference from "@/data/catalog.json";
import type { Catalog, Story } from "./types";
import { normalizeStory } from "./editorial";
import { connectDB } from "./db";
import { EditorialModel, PlaylistModel, Resources, SettingsModel, StoryModel } from "./models";
export const getCatalog = cache(async (): Promise<Catalog> => {
  const fallback: Catalog = {
    stories: reference.stories.map(s => normalizeStory(s.id, s.title, { duration: s.duration, publishedAt: s.publishedAt, episode: s.episode ?? undefined, artists: s.artists, format: s.format as Story["format"], source: `https://www.youtube.com/watch?v=${s.id}`, thumbnail: `/images/thumbnails/${s.id}.jpg` })),
    playlists: [],
    channel: { title: "Mir Afsar Ali", description: "Every Bengali's comfort space, where stories are served by the master storyteller himself.", subscribers: 2090000, views: 430388353, videos: 1805, fetchedAt: "2026-12-13T00:00:00.000Z", source: "user-provided" },
    source: "reference-catalog", lastSync: null
  };
  if (!process.env.MONGODB_URI) return fallback;
  try {
    await connectDB();
    const cutoff = new Date(Date.now() - 30 * 86400000);
    const [records, metadata, playlists, channel, sync, publicResources, siteSettings] = await Promise.all([
      StoryModel.find({ available: true, fetchedAt: { $gt: cutoff } }).lean(),
      EditorialModel.find({ published: true }).lean(),
      PlaylistModel.find({ fetchedAt: { $gt: cutoff } }).lean(),
      SettingsModel.findOne({ key: "channel", updatedAt: { $gt: cutoff } }).lean(),
      SettingsModel.findOne({ key: "lastSync" }).lean(),
      Promise.all(Object.entries(Resources).map(async([kind,model])=>[kind,await model.find({published:true}).select("slug name nameBn description image source data -_id").lean()])),
      SettingsModel.find({key:{$in:["site","homepage"]}}).lean()
    ]);
    const byId = new Map(metadata.map(m => [m.videoId, m]));
    const baseStories=records.length?records.map(record=>({...normalizeStory(record.id,record.youtube.officialTitle,record.youtube),fetchedAt:record.fetchedAt.toISOString()})):sync?.value?[]:fallback.stories;
    const stories = baseStories.map(story => {
      const edit = byId.get(story.id);
      const editorial = edit ? Object.fromEntries(Object.entries(edit).filter(([key]) => ["title", "titleBn", "author", "artists", "genres", "character", "series", "format", "synopsis", "episode", "featured"].includes(key))) : {};
      return { ...story, ...editorial, editorialSource: edit?.source||story.editorialSource } as Story;
    });
    return { stories, playlists: playlists.map(p => p.data), channel: channel?.value || fallback.channel, source: records.length||sync?.value?"youtube-api":"reference-catalog", lastSync: sync?.value || null, resources:JSON.parse(JSON.stringify(Object.fromEntries(publicResources))), homepage:siteSettings.find(s=>s.key==="homepage")?.value,site:siteSettings.find(s=>s.key==="site")?.value };
  } catch { return fallback; }
});
