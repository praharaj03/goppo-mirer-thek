"use client";
import { BookOpen } from "lucide-react";
export default function ErrorPage({reset}:{reset:()=>void}){return <div className="empty-state"><BookOpen/><h2>A little pause in the story</h2><p>Something interrupted this page. Your saved library is still on this device.</p><button className="button button-gold" onClick={reset}>Try this chapter again</button></div>;}
