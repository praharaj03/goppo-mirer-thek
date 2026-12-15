import { PageCatalog } from "@/components/providers";
import { routeCatalog } from "@/lib/catalog-page";
import { headers } from "next/headers";
import {AccountPage} from "@/components/auth-form";
import type { Metadata } from "next";
import {profileSlug} from "@/lib/people";
import { notFound,redirect } from "next/navigation";
import { getCatalog } from "@/lib/catalog";
import { catalogGenres } from "@/lib/editorial";
import { routeMetadata, publicProfiles, siteOrigin } from "@/lib/seo";

import { connectDB } from "@/lib/db";
import { publicPlaylist } from "@/lib/playlists";
import { SeriesProgress } from "@/components/series";
import { Explorer } from "@/components/explorer";
import { StoryDetail } from "@/components/story-detail";
import { Directory, GenreDirectory, OfficialPlaylists } from "@/components/directories";
import { Calendar, Surprise } from "@/components/discovery-tools";
import { LibraryPage, PlaylistDetail } from "@/components/library";
import { Statistics } from "@/components/statistics";
import { LegalPage } from "@/components/legal";
import { SettingsPage } from "@/components/settings";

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
export default async function Page(props:Props){
 const [route,id]=await decodedPath(props.params);
 const query=Object.fromEntries(Object.entries(await props.searchParams).filter(([key])=>key!=="upload").map(([k,v])=>[k,Array.isArray(v)?v[0]:v||""]));
 const content=await renderPage(props.params,query);
 if(["settings","profile","sign-in","sign-up","sso-callback","privacy","terms","contact","about"].includes(route))return content;
 return <PageCatalog catalog={routeCatalog(await getCatalog(),route,id,query)}>{content}</PageCatalog>
}
async function renderPage(params:Props["params"],query:Record<string,string>){
 const path=await decodedPath(params),[route,id]=path;const authEnabled=Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY&&process.env.CLERK_SECRET_KEY);
 if(path.length>2)notFound();
 if(authEnabled&&!id&&["sign-in","sign-up","sso-callback"].includes(route))return <AccountPage route={route}/>;
 if(["explore","stories","search","latest","trending"].includes(route)&&!id){return <Explorer ranking={route==="trending"?"views":route==="latest"?"latest":undefined} key={`${route}-${JSON.stringify(query)}`} initial={{...query,...(route==="trending"?{sort:query.sort||"views"}:{})}} title={route==="latest"?"Fresh from the thek":route==="trending"?"The stories people return to":route==="search"?"A world waiting to be found":route==="stories"?"Every story has a place":"Follow your curiosity"} subtitle={route==="trending"?"Ranked by official YouTube metrics when available. Reference entries have no fabricated popularity counts.":undefined}/>;}
 if(route==="story"&&id){const {stories}=await getCatalog();const story=stories.find(s=>s.slug===id||s.id===id);if(!story)notFound();return <><script nonce={(await headers()).get("x-nonce") ?? undefined} type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({"@context":"https://schema.org","@type":"CreativeWork",name:story.title,inLanguage:"bn",url:`${siteOrigin}/story/${encodeURIComponent(story.slug)}`,isBasedOn:story.source,...(story.author!=="Credits in original description"?{author:{"@type":"Person",name:story.author}}:{})}).replace(/</g,"\\u003c")}}/><script nonce={(await headers()).get("x-nonce")??undefined} type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[["Home","/"],["Stories","/stories"],[story.title,"/story/"+encodeURIComponent(story.slug)]].map(([name,path],i)=>({"@type":"ListItem",name,item:siteOrigin+path,position:i+1}))}).replace(/</g,"\\u003c")}}/><StoryDetail key={story.id} story={story}/></>;}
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
 if(route==="series"&&id){const {stories,resources}=await getCatalog();const name=resources?.series?.find(s=>s.slug===id)?.name||stories.find(s=>s.series&&slugify(s.series)===id)?.series;if(!name)notFound();return <><SeriesProgress name={name}/><Explorer initial={{series:name,sort:"oldest"}} title={name}/></>;}
 if(route==="playlists"&&!id)return <OfficialPlaylists/>;
 if(route==="playlist"&&id){if(!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id)&&!(await getCatalog()).playlists.some(p=>p.id===id))notFound();let shared:PersonalPlaylist|null=null;if(process.env.MONGODB_URI&&/^[\da-f-]{36}$/i.test(id)){try{await connectDB();shared=await publicPlaylist(id);}catch{}}return <PlaylistDetail id={id} shared={shared}/>;}
 if(route==="library"&&(!id||["history","favorites","watch-later","playlists","bookmarks"].includes(id)))return <LibraryPage section={id}/>;
 if(route==="statistics"&&!id)return <Statistics/>;
 if(route==="calendar"&&!id)return <Calendar/>;
 if(route==="surprise"&&!id)return <Surprise/>;
 if(["settings","profile"].includes(route)&&!id)return <SettingsPage authEnabled={authEnabled} profile={route==="profile"}/>;
 if(["about","contact","privacy","terms"].includes(route)&&!id)return <LegalPage kind={route as "about"|"contact"|"privacy"|"terms"}/>;
 notFound();
}
