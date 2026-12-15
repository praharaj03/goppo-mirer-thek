import { youtubeThumbnail, isUpload } from "./images";
import {createHash} from "node:crypto";

import { creditedStory } from "./credits";
import { attachPodcast } from "./podcast";
import { personName,profileSlug } from "./people";
import { readdir } from "node:fs/promises";
import { withRecentUploads } from "./youtube-feed";
import { cache } from "react";
import { unstable_cache } from "next/cache";
const publicResourcesFor=unstable_cache(async (kind:string)=>{
  await connectDB();
  const rows=await Resources[kind].find({published:true})
    .select("slug name nameBn description image source createdAt publishedAt -_id").lean();
  return JSON.parse(JSON.stringify(rows));
},["public-profiles-v1"],{tags:["catalog"],revalidate:60});
import reference from "@/data/catalog.json";
import type { Catalog, Story } from "./types";
import { normalizeStory, VIDEO_PLAYLIST_ID } from "./editorial";
import { connectDB } from "./db";
import { EditorialModel, PlaylistModel, Resources, SettingsModel, StoryModel } from "./models";
import { videoPlaylistIds } from "./youtube";
// Older snapshots mixed channel formats. Verify those IDs until the next full sync.
const legacyVideoIds = unstable_cache(videoPlaylistIds, [VIDEO_PLAYLIST_ID], { revalidate: 3600 });
async function readCatalog(): Promise<Catalog> {
  const fallback: Catalog = {
    stories: reference.stories.map(s => normalizeStory(s.id, s.title, { duration: s.duration, publishedAt: s.publishedAt, episode: s.episode ?? undefined, artists: s.artists, format: s.format as Story["format"], source: `https://www.youtube.com/watch?v=${s.id}` })),
    playlists: [],
    channel: { title: "Mir Afsar Ali", description: "Every Bengali's comfort space, where stories are served by the master storyteller himself.", subscribers: 2090000, views: 430388353, videos: 1805, fetchedAt: "2026-12-13T00:00:00.000Z", source: "user-provided" },
    source: "reference-catalog", lastSync: null
  };
  if (!process.env.MONGODB_URI) return fallback;
  try {
    await connectDB();

    const cutoff = new Date(Date.now() - 30 * 86400000);
    const [cached, metadata, playlists, channel, sync, publicResources, siteSettings] = await Promise.all([
      // Exclude legacy records immediately, even before the next full sync.
      StoryModel.find({
        available: true, fetchedAt: { $gt: cutoff },
        "youtube.isShort": { $ne: true }, "youtube.broadcast": null,
      }).select("-youtube.isShort -youtube.broadcast -youtube.startedAt -youtube.scheduledAt -_id").lean(),
      EditorialModel.find({ published: true }).lean(),
      PlaylistModel.find({ fetchedAt: { $gt: cutoff } }).lean(),
      SettingsModel.findOne({ key: "channel", updatedAt: { $gt: cutoff } }).lean(),
      SettingsModel.findOne({ key: "lastSync" }).lean(),
      Promise.all(Object.keys(Resources).map(async kind=>[kind,await publicResourcesFor(kind)])),
      SettingsModel.find({key:{$in:["site","homepage"]}}).lean()
    ]);
    const legacy = cached.some(row => !row.videoPlaylist) ? new Set(await legacyVideoIds()) : null;
    const records = cached.filter(row => row.videoPlaylist === VIDEO_PLAYLIST_ID || legacy?.has(row.id));
    const byId = new Map(metadata.map(m => [m.videoId, m]));
    const baseStories=records.length?records.map(record=>({...normalizeStory(record.id,record.youtube.officialTitle,record.youtube),fetchedAt:record.fetchedAt.toISOString()})):sync?.value?[]:fallback.stories;
    const stories = baseStories.map(story => {
      story=creditedStory(story);
      const edit = byId.get(story.id);
      const editorial = edit ? Object.fromEntries(Object.entries(edit).filter(([key]) => ["title", "titleBn", "author", "artists", "genres", "character", "work","seriesOrder", "series", "format", "synopsis", "episode", "featured"].includes(key))) : {};
      const format = editorial.format ?? story.format;
      return { ...story, ...editorial,...(edit?.author?{authors:undefined}:{}), format: format === "short" ? "story" : format, editorialSource: edit?.source||story.editorialSource } as Story;
    });
    const available = new Set(stories.map(story => story.id));
    const videoPlaylists = playlists.flatMap(({data}) => {
      const videoIds = data.videoIds.filter((id:string) => available.has(id));
      return videoIds.length ? [{...data, videoIds, count:videoIds.length, thumbnail:youtubeThumbnail(videoIds[0])}] : [];
    });
    return { stories, playlists: videoPlaylists, channel: channel?.value || fallback.channel, source: records.length||sync?.value?"youtube-api":"reference-catalog", lastSync: sync?.value || null, resources:JSON.parse(JSON.stringify(Object.fromEntries(publicResources))), homepage:siteSettings.find(s=>s.key==="homepage")?.value,site:siteSettings.find(s=>s.key==="site")?.value };
  } catch { return fallback; }
}
async function loadCatalog():Promise<Catalog>{
  const [catalog,media]=await Promise.all([readCatalog(),readdir("public/media").catch(()=>[] as string[])]);
  let stories=catalog.stories;
  delete catalog.channel.thumbnail;
  // Project only display settings into the public catalog and the client context.
  if (catalog.site) {
    const { title, tagline } = catalog.site;
    catalog.site = {title, tagline};
  }
  if (catalog.homepage) {
    const { featuredVideoId, announcement } = catalog.homepage;
    catalog.homepage = {featuredVideoId, announcement};
  }
  for (const profiles of Object.values(catalog.resources || {})) {
    for (const profile of profiles) if (profile.image && !isUpload(profile.image)) delete profile.image;
  }
  if(catalog.source==="reference-catalog")stories=await withRecentUploads(stories);
  if(catalog.source==="reference-catalog")stories = stories.map(creditedStory);
  for(const kind of ["artists","authors"]){
    if(!catalog.resources?.[kind])continue;
    catalog.resources[kind]=catalog.resources[kind].map(profile=>({
      ...profile, name:personName(kind,profile.name), slug:profileSlug(kind,profile.slug)
    }));
  }
  const versions=stories.map(s=>[s.id,s.officialTitle,s.publishedAt].join(":")).sort();
  catalog.releaseVersion=createHash("sha256").update(JSON.stringify([catalog.lastSync,versions,catalog.resources?.announcements])).digest("hex").slice(0,20);
  if(!media.length)return {...catalog,stories:await attachPodcast(stories)};
  const files=new Set(media);
  return {...catalog,stories:await attachPodcast(stories.map(story=>{
    const audio=files.has(story.id+".mp3")?"/media/"+story.id+".mp3":undefined;
    const video=files.has(story.id+".mp4")?"/media/"+story.id+".mp4":undefined;
    return audio||video?{...story,media:{audio,video}}:story;
  }))};
}

// Share only public metadata, never library or account data. Avoid repeating a
// full MongoDB archive read for every page, metadata lookup and API request.
let snapshot: {expires:number;value:Promise<Catalog>}|undefined;
export const getCatalog=cache(()=>{
  if(!snapshot||snapshot.expires<=Date.now()){
    const value=loadCatalog();
    snapshot={expires:Date.now()+60_000,value};
    value.catch(()=>{if(snapshot?.value===value)snapshot=undefined});
  }
  return snapshot.value;
});

export function invalidateCatalog(){snapshot=undefined}
