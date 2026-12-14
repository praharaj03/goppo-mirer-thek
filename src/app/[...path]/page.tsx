import { headers } from "next/headers";
import {ChannelPage} from "@/components/channel";
import {ShortsPage} from "@/components/upload-tabs";
import {AccountPage} from "@/components/auth-form";
import type { Metadata } from "next";
import {profileSlug} from "@/lib/people";
import { notFound,redirect } from "next/navigation";
import { Suspense } from "react";
import { getCatalog } from "@/lib/catalog";
import { catalogGenres } from "@/lib/editorial";
import { routeMetadata, publicProfiles, siteOrigin } from "@/lib/seo";
import { requireAdmin, HttpError } from "@/lib/security";
import { connectDB } from "@/lib/db";
import { UserPlaylistModel } from "@/lib/models";
import { Explorer } from "@/components/explorer";
import { StoryDetail } from "@/components/story-detail";
import { Directory, GenreDirectory, OfficialPlaylists } from "@/components/directories";
import { Calendar, Surprise } from "@/components/discovery-tools";
import { LibraryPage, PlaylistDetail } from "@/components/library";
import { Statistics } from "@/components/statistics";
import { LegalPage } from "@/components/legal";
import { SettingsPage } from "@/components/settings";
import { Admin, AdminAccess } from "@/components/admin";
import type { PersonalPlaylist } from "@/lib/types";
import { slugify } from "@/lib/utils";
interface Props {params:Promise<{path:string[]}>;searchParams:Promise<Record<string,string|string[]|undefined>>}
export const dynamic="force-dynamic";
async function decodedPath(params: Props["params"]) {
  const { path } = await params;
  try {
    return path.map(segment => decodeURIComponent(segment));
  } catch {
    notFound();
  }
}
export async function generateMetadata({params}:Props):Promise<Metadata>{
  return routeMetadata(await getCatalog(), await decodedPath(params));
}
export default async function Page({params,searchParams}:Props){
 const path=await decodedPath(params),[route,id]=path,query=Object.fromEntries(Object.entries(await searchParams).map(([k,v])=>[k,Array.isArray(v)?v[0]:v||""]));const authEnabled=Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY&&process.env.CLERK_SECRET_KEY);
 if(path.length>2)notFound();
 if((route==="posts"||route==="live")&&!id)return <ChannelPage tab={route}/>;
 if(route==="shorts"&&!id)return <ShortsPage/>;
 if(authEnabled&&!id&&["sign-in","sign-up","sso-callback"].includes(route))return <AccountPage route={route}/>;
 if(["explore","stories","search","latest","trending"].includes(route)&&!id){return <Explorer ranking={route==="trending"?"views":route==="latest"?"latest":undefined} key={`${route}-${JSON.stringify(query)}`} initial={{...query,...(route==="trending"?{sort:query.sort||"views"}:{})}} title={route==="latest"?"Fresh from the thek":route==="trending"?"The stories people return to":route==="search"?"A world waiting to be found":route==="stories"?"Every story has a place":"Follow your curiosity"} subtitle={route==="trending"?"Ranked by official YouTube metrics when available. Reference entries have no fabricated popularity counts.":undefined}/>;}
 if(route==="story"&&id){const {stories}=await getCatalog();const story=stories.find(s=>s.slug===id||s.id===id);if(!story)notFound();return <><script nonce={(await headers()).get("x-nonce") ?? undefined} type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({"@context":"https://schema.org","@type":"CreativeWork",name:story.title,inLanguage:"bn",url:`${siteOrigin}/story/${encodeURIComponent(story.slug)}`,isBasedOn:story.source,...(story.author!=="Credits in original description"?{author:{"@type":"Person",name:story.author}}:{})}).replace(/</g,"\\u003c")}}/><StoryDetail key={story.id} story={story}/></>;}
 if(route==="genres"&&!id)return <GenreDirectory/>;
 if(route==="genre"&&id){const catalog=await getCatalog();const genre=catalogGenres(catalog.resources).find(g=>g.slug===id);if(!genre)notFound();return <Explorer initial={{...query,genre:id}} title={`${genre.name}${genre.bn?` · ${genre.bn}`:""}`} subtitle={genre.description}/>;}
 if(["authors","artists","characters"].includes(route)&&!id)return <Directory kind={route as "authors"|"artists"|"characters"}/>;
 if((route==="author"||route==="artist"||route==="character")&&id){
   const kind = `${route}s` as const;
   const canonical=profileSlug(kind,id);
   if(canonical!==id)redirect(`/${route}/${canonical}`);
   const profile = publicProfiles(await getCatalog(), kind).find(p => p.slug === id || slugify(p.name) === id);
   if(!profile) notFound();
   return <Directory kind={kind} slug={profile.slug}/>;
 }
 if(route==="series"&&id){const {stories,resources}=await getCatalog();const name=resources?.series?.find(s=>s.slug===id)?.name||stories.find(s=>s.series&&slugify(s.series)===id)?.series;if(!name)notFound();return <Explorer initial={{series:name,sort:"oldest"}} title={name}/>;}
 if(route==="playlists"&&!id)return <OfficialPlaylists/>;
 if(route==="playlist"&&id){let shared:PersonalPlaylist|null=null;if(process.env.MONGODB_URI&&/^[\da-f-]{36}$/i.test(id)){try{await connectDB();const p=await UserPlaylistModel.findOne({id,visibility:"public"}).lean();if(p)shared={id:p.id,name:p.name,description:p.description||"",storyIds:p.storyIds,visibility:p.visibility,updatedAt:p.updatedAt.toISOString()};}catch{}}return <PlaylistDetail id={id} shared={shared}/>;}
 if(route==="library"&&(!id||["history","favorites","watch-later","playlists","bookmarks"].includes(id)))return <LibraryPage section={id}/>;
 if(route==="statistics"&&!id)return <Statistics/>;
 if(route==="calendar"&&!id)return <Calendar/>;
 if(route==="surprise"&&!id)return <Surprise/>;
 if(["settings","profile"].includes(route)&&!id)return <SettingsPage authEnabled={authEnabled} profile={route==="profile"}/>;
 if(["about","contact","privacy","terms"].includes(route)&&!id)return <LegalPage kind={route as "about"|"contact"|"privacy"|"terms"}/>;
 if(route==="admin"&&!id){try{await requireAdmin();return <Admin/>;}catch(e){return <AdminAccess authEnabled={authEnabled} message={e instanceof HttpError?e.message:"Administrator sign-in and database configuration are required."}/>;}}
 notFound();
}
