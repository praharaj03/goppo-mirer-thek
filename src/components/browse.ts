"use client";
import {useEffect,useState} from "react";
import type {Story} from "@/lib/types";
export async function browse<T>(body:object,signal?:AbortSignal):Promise<T>{
  const response=await fetch("/api/browse",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal});
  if(!response.ok)throw Error("Could not load stories.");
  return response.json();
}
export function useSuggestions(q:string){
 const [result,setResult]=useState<{stories:Story[];q:string}>();
 useEffect(()=>{
   if(!q.trim())return;
   const controller=new AbortController();
   const timer=setTimeout(()=>void browse<{stories:Story[]}>({kind:"suggest",q},controller.signal)
     .then(data=>setResult({...data,q})).catch(()=>{}),180);
   return ()=>{clearTimeout(timer);controller.abort()};
 },[q]);
 return result?.q===q?result:undefined;
}
