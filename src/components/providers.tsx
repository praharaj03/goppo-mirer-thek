"use client";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useAuth } from "@clerk/nextjs";
import { MotionConfig } from "framer-motion";
import { CheckCircle2, X } from "lucide-react";
import type { Catalog } from "@/lib/types";
import { emptyLibrary, useLibrary, useNotice } from "@/lib/store";
import { chooseCloudLibrary } from "@/lib/library-sync";
const CatalogContext = createContext<Catalog | null>(null);
export function useCatalog(){const catalog=useContext(CatalogContext);if(!catalog)throw new Error("Catalog provider is missing");return catalog;}
export function Providers({catalog,authEnabled,children}:{catalog:Catalog;authEnabled:boolean;children:ReactNode}) {
  const message=useNotice(s=>s.message),dismiss=useNotice(s=>s.dismiss);
  useEffect(()=>{if(!message)return;const timer=setTimeout(dismiss,5000);return()=>clearTimeout(timer);},[message,dismiss]);
  useEffect(()=>{if("serviceWorker" in navigator)navigator.serviceWorker.register("/sw.js").catch(()=>{});},[]);
  return <CatalogContext.Provider value={catalog}><MotionConfig reducedMotion="user">{authEnabled?<LibrarySync/>:null}{children}{message?<div className="toast" role="status"><CheckCircle2 size={19}/><span>{message}</span><button onClick={dismiss} className="icon-button" aria-label="Dismiss notification"><X size={17}/></button></div>:null}</MotionConfig></CatalogContext.Provider>;
}
function LibrarySync(){
  const {userId,isLoaded}=useAuth(); const [loaded,setLoaded]=useState<string|null>(null);const last=useRef("");const revision=useRef(0);const data=useLibrary(s=>s.data),ready=useLibrary(s=>s.ready);
  useEffect(()=>{if(!isLoaded||!ready)return;if(!userId){if(useLibrary.getState().cloudOwner)useLibrary.getState().clear();setLoaded(null);return;}let active=true;fetch("/api/library",{cache:"no-store"}).then(r=>r.ok?r.json():Promise.reject()).then(result=>{if(!active)return;const next=chooseCloudLibrary(useLibrary.getState(),userId,result.data,result.revision,emptyLibrary);revision.current=result.revision;useLibrary.getState().replace(next,result.revision,userId);last.current=JSON.stringify(result.data||{});setLoaded(userId);}).catch(()=>useNotice.getState().show("Cloud sync is unavailable. Your library is saved on this device."));return()=>{active=false;};},[userId,isLoaded,ready]);
  useEffect(()=>{if(!userId||loaded!==userId)return;const serialized=JSON.stringify(data);if(serialized===last.current)return;const timer=setTimeout(async()=>{try{const response=await fetch("/api/library",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({data,revision:revision.current})});const result=await response.json();if(!response.ok)throw new Error(result.error);revision.current=result.revision;useLibrary.getState().setRevision(result.revision);last.current=serialized;}catch(error){useNotice.getState().show(error instanceof Error?error.message:"Sync failed. Your changes are saved on this device.");}},1200);return()=>clearTimeout(timer);},[data,userId,loaded]);
  return null;
}
