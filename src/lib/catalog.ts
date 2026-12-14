import { youtubeThumbnail, isUpload } from "./images";
import {createHash} from "node:crypto";
import {refreshReleases} from "./youtube";
import { creditedStory } from "./credits";
import { attachPodcast } from "./podcast";
import { personName,profileSlug } from "./people";
import { readdir } from "node:fs/promises";
import { withRecentUploads } from "./youtube-feed";
import { cache } from "react";
import reference from "@/data/catalog.json";
import type { Catalog, Story } from "./types";
import { normalizeStory } from "./editorial";
import { connectDB } from "./db";
import { EditorialModel, PlaylistModel, Resources, SettingsModel, StoryModel } from "./models";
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
    await refreshReleases().catch(()=>console.warn("Could not refresh recent GMT releases. Using the saved archive."));
    const cutoff = new Date(Date.now() - 30 * 86400000);
    const [records, metadata, playlists, channel, sync, publicResources, siteSettings] = await Promise.all([
      StoryModel.find({ available: true, fetchedAt: { $gt: cutoff } }).lean(),
      EditorialModel.find({ published: true }).lean(),
      PlaylistModel.find({ fetchedAt: { $gt: cutoff } }).lean(),
      SettingsModel.findOne({ key: "channel", updatedAt: { $gt: cutoff } }).lean(),
      SettingsModel.findOne({ key: "lastSync" }).lean(),
      Promise.all(Object.entries(Resources).map(async([kind,model])=>[kind,await model.find({published:true}).sort(kind==="posts"?{createdAt:-1}:{}).select("slug name nameBn description image source createdAt publishedAt -_id").lean()])),
      SettingsModel.find({key:{$in:["site","homepage"]}}).lean()
    ]);
    const byId = new Map(metadata.map(m => [m.videoId, m]));
    const baseStories=records.length?records.map(record=>({...normalizeStory(record.id,record.youtube.officialTitle,record.youtube),fetchedAt:record.fetchedAt.toISOString()})):sync?.value?[]:fallback.stories;
    const stories = baseStories.map(story => {
      const edit = byId.get(story.id);
      const editorial = edit ? Object.fromEntries(Object.entries(edit).filter(([key]) => ["title", "titleBn", "author", "artists", "genres", "character", "series", "format", "synopsis", "episode", "featured"].includes(key))) : {};
      return { ...story, ...editorial, editorialSource: edit?.source||story.editorialSource } as Story;
    });
    return { stories, playlists: playlists.map(({data}) => ({...data,thumbnail:youtubeThumbnail(data.videoIds?.[0])})), channel: channel?.value || fallback.channel, source: records.length||sync?.value?"youtube-api":"reference-catalog", lastSync: sync?.value || null, resources:JSON.parse(JSON.stringify(Object.fromEntries(publicResources))), homepage:siteSettings.find(s=>s.key==="homepage")?.value,site:siteSettings.find(s=>s.key==="site")?.value };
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
  else if(stories.some(s=>s.isShort===undefined)){
    // Enrich older syncs with feed links without replacing Data API metrics.
    const recent=await withRecentUploads([]);
    const types=new Map(recent.map(s=>[s.id,s.isShort]));
    stories=stories.map(s=>types.has(s.id)?{...s,isShort:types.get(s.id)??s.isShort}:s);
  }
  stories = stories.map(creditedStory);
  for(const kind of ["artists","authors"]){
    if(!catalog.resources?.[kind])continue;
    catalog.resources[kind]=catalog.resources[kind].map(profile=>({
      ...profile, name:personName(kind,profile.name), slug:profileSlug(kind,profile.slug)
    }));
  }
  const versions=stories.map(s=>[s.id,s.officialTitle,s.broadcast,s.startedAt,s.scheduledAt,s.isShort].join(":")).sort();
  catalog.releaseVersion=createHash("sha256").update(JSON.stringify([catalog.lastSync,versions,catalog.resources?.posts,catalog.resources?.announcements])).digest("hex").slice(0,20);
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
