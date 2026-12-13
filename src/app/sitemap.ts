import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog";
import { genres } from "@/lib/editorial";
import { slugify } from "@/lib/utils";
export const revalidate=3600;
export default async function sitemap():Promise<MetadataRoute.Sitemap>{const base=process.env.NEXT_PUBLIC_SITE_URL||"http://localhost:3000",{stories}=await getCatalog();return [...["","/explore","/stories","/genres","/authors","/artists","/characters","/playlists","/latest","/statistics","/calendar","/about","/contact","/privacy","/terms"].map(route=>({url:`${base}${route}`,changeFrequency:"weekly" as const,priority:route?0.7:1})),...stories.map(s=>({url:`${base}/story/${s.slug}`,changeFrequency:"weekly" as const,priority:.8})),...genres.map(g=>({url:`${base}/genre/${g.slug}`,priority:.6})),...[...new Set(stories.map(s=>s.author).filter(a=>a!=="Credits in original description"))].map(a=>({url:`${base}/author/${slugify(a)}`,priority:.6}))];}
