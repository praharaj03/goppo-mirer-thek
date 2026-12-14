"use client";
import { useEffect, useMemo, useState } from "react";
import { Grid2X2, List, Search, SlidersHorizontal, X, Compass } from "lucide-react";
import { useCatalog } from "./providers";
import { rankedUploads, filterStories, type StoryFilters } from "@/lib/discovery";
import { storyAuthors } from "@/lib/people";
import {Finder} from "./finder";
import { browse } from "./browse";
import type { Story } from "@/lib/types";
import { useLibrary } from "@/lib/store";
import { catalogGenres } from "@/lib/editorial";
import { StoryCard, StorySkeletons } from "./story-card";
import { PageHeading, EmptyState } from "./shared";
export function Explorer({ranking,initial={},title="Follow your curiosity",subtitle="A familiar voice. An unfamiliar world. Find a story that speaks to you."}:{ranking?:"latest"|"views";initial?:StoryFilters;title?:string;subtitle?:string}){
 const {stories:catalogStories,resources,source,search}=useCatalog(),stories=useMemo(()=>ranking?rankedUploads(catalogStories,ranking):catalogStories,[catalogStories,ranking]),data=useLibrary(s=>s.data),[filters,setFilters]=useState<StoryFilters>(initial),[query,setQuery]=useState(initial.q||""),[advanced,setAdvanced]=useState(false),[view,setView]=useState("grid"),[page,setPage]=useState(1);
 useEffect(()=>{const timer=setTimeout(()=>setFilters(f=>(f.q||"")===query?f:{...f,q:query}),250);return()=>clearTimeout(timer);},[query]);
 useEffect(()=>{const params=new URLSearchParams(Object.entries(filters).filter(([,v])=>Boolean(v)) as [string,string][]);window.history.replaceState(null,"",`${window.location.pathname}${params.size?`?${params}`:""}`);setPage(1);},[filters]);
 const reset=()=>{setQuery("");setFilters({sort:ranking==="views"?"views":undefined});};
 const local=useMemo(()=>filterStories(stories,filters).filter(s=>filters.sort==="views"||filters.sort==="likes"||filters.sort==="comments"?s[filters.sort]!=null:true).filter(s=>!filters.status||(filters.status==="favorites"?data.favorites.includes(s.id):filters.status==="completed"?data.completed.includes(s.id):!data.completed.includes(s.id))),[stories,filters,data.favorites,data.completed]);
 const ids=filters.status==="favorites"?data.favorites:filters.status?data.completed:undefined;
 const key=JSON.stringify({kind:"page",filters,page,ranking,ids});
 const [first]=useState(key);
 const [result,setResult]=useState<{key:string;stories:Story[];queue:string[];total:number}>();
 const [failure,setFailure]=useState("");
 const server=!!search && (key!==first || !!ids);
 useEffect(()=>{
   if(!server)return;
   const controller=new AbortController();
   setFailure("");
   browse<{stories:Story[];queue:string[];total:number}>(JSON.parse(key),controller.signal)
     .then(r=>{if(!controller.signal.aborted)setResult({...r,key})})
     .catch(()=>{if(!controller.signal.aborted)setFailure(key)});
   return ()=>controller.abort();
 },[server,key]);
 const change=(name:keyof StoryFilters,value:string)=>setFilters(f=>({...f,[name]:value}));
 const unique=(key:"author"|"character"|"series")=>search?.options[key]??[...new Set((key==="author"?stories.flatMap(storyAuthors):stories.map(s=>s[key])).filter((s):s is string=>Boolean(s)&&s!=="Credits in original description"))].sort();
 const select=(name:keyof StoryFilters,label:string,values:{value:string;label:string}[])=> <select className="filter-select" value={filters[name]||""} onChange={e=>change(name,e.target.value)} aria-label={label}><option value="">{label}</option>{values.map(v=><option value={v.value} key={v.value}>{v.label}</option>)}</select>;
 const options=(arr:string[])=>arr.map(s=>({value:s,label:s}));
 const queue=search?(server?result?.queue||[]:search.queue):local.map(s=>s.id);
 const visible=search?(server?result?.stories||[]:catalogStories):local.slice((page-1)*24,page*24);
 const count=queue.length,pageCount=Math.ceil(count/24);
 const loading=server && result?.key!==key && failure!==key;
 return <><PageHeading eyebrow="THE STORY LIBRARY" title={title} description={ranking && !stories.length?"YouTube data is currently unavailable.":ranking && source==="reference-catalog"?"Based on the latest uploads in the official YouTube channel feed.":subtitle}/><div className="explorer-search"><Search size={21}/><input aria-label="Search the story library" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Try a story, an author, or ‘তারানাথ’..."/>{query?<button className="icon-button" onClick={()=>setQuery("")} aria-label="Clear search"><X size={18}/></button>:null}</div>{query.trim()&&<Finder key={JSON.stringify([query,filters])} query={query} filters={filters}/>}<div className="filter-bar">{select("genre","All genres",catalogGenres(resources).map(g=>({value:g.slug,label:g.name})))}{select("author","All authors",options(unique("author")))}{select("duration","Any duration",[{value:"short",label:"Under 30 minutes"},{value:"medium",label:"30–60 minutes"},{value:"long",label:"1–2 hours"},{value:"epic",label:"2 hours and beyond"}])}{select("format","All formats",[{value:"story",label:"Stories"},{value:"compilation",label:"Compilations"},{value:"trailer",label:"Trailers"},{value:"other",label:"Other uploads"}])}<button className={`button button-outline button-sm ${advanced?"gold":""}`} onClick={()=>setAdvanced(!advanced)} aria-expanded={advanced}><SlidersHorizontal size={14}/>More filters</button>{Object.values(filters).some(Boolean)?<button className="button button-ghost button-sm" onClick={reset}><X size={13}/>Reset</button>:null}</div>{advanced?<div className="filter-bar" style={{paddingTop:15}}>{select("character","All characters",options(unique("character")))}{select("series","All series",options(unique("series")))}{select("artist","All voice artists",options(search?.options.artist??[...new Set(stories.flatMap(s=>s.artists))].sort()))}{select("year","All years",options(search?.options.year??[...new Set(stories.filter(s=>s.publishedAt).map(s=>s.publishedAt.slice(0,4)))].sort().reverse()))}{select("status","All listening states",[{value:"completed",label:"Completed"},{value:"unfinished",label:"Not completed"},{value:"favorites",label:"My favorites"}])}<input className="filter-select" aria-label="Episode number" type="number" min="1" placeholder="Episode #" value={filters.episode||""} onChange={e=>change("episode",e.target.value)}/><input className="filter-select" aria-label="Minimum views" type="number" min="0" placeholder="Minimum views" value={filters.minViews||""} onChange={e=>change("minViews",e.target.value)}/><input className="filter-select" aria-label="Minimum likes" type="number" min="0" placeholder="Minimum likes" value={filters.minLikes||""} onChange={e=>change("minLikes",e.target.value)}/></div>:null}<div className="results-toolbar">{loading ? <span className="skeleton result-count-placeholder" aria-hidden="true" /> : <span><strong>{count}</strong> {count===1?"video":"videos"}</span>}<div className="results-actions">{select("sort","Newest first",[{value:"oldest",label:"Oldest first"},{value:"views",label:"Most viewed"},{value:"likes",label:"Most liked"},{value:"comments",label:"Most commented"},{value:"az",label:"Title: A–Z"},{value:"shortest",label:"Shortest first"},{value:"longest",label:"Longest first"}])}<div className="view-toggle"><button className={`icon-button ${view==="grid"?"active":""}`} onClick={()=>setView("grid")} aria-label="Grid view" aria-pressed={view==="grid"}><Grid2X2 size={16}/></button><button className={`icon-button ${view==="list"?"active":""}`} onClick={()=>setView("list")} aria-label="List view" aria-pressed={view==="list"}><List size={17}/></button></div></div></div>{failure===key?<p role="alert">Could not load stories. Check your connection and try again.</p>:loading?<StorySkeletons layout={view==="list"?"list":"grid"}/>:visible.length?<div className={view==="grid"?"story-grid":"story-list"}>{visible.map(s=><StoryCard showBothTitles key={s.id} story={s} list={view==="list"} queue={queue}/>)}</div>:<EmptyState icon={Compass} title="No matching videos" description="Try another search or reset your filters." action={<button className="button button-gold" onClick={reset}>Reset filters</button>}/>} {pageCount>1?<nav className="pagination" aria-label="Story pages"><button disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button>{Array.from({length:pageCount},(_,i)=>i+1).filter(i=>i===1||i===pageCount||Math.abs(i-page)<=1).map(i=><button key={i} className={i===page?"active":""} aria-current={i===page?"page":undefined} onClick={()=>setPage(i)}>{i}</button>)}<button disabled={page===pageCount} onClick={()=>setPage(page+1)}>Next</button></nav>:null}</>;
}
