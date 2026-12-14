import { artwork } from "@/lib/images";
import type { MetadataRoute } from "next";
export default function manifest():MetadataRoute.Manifest{return {name:"Goppo Mir-er Thek",short_name:"GMT Library",description:"A world within words. An independent Bengali story library.",start_url:"/",scope:"/",display:"standalone",background_color:"#080808",theme_color:"#080808",icons:[{src:artwork("/icon-192.png"),sizes:"192x192",type:"image/png",purpose:"any"},{src:artwork("/icon-512.png"),sizes:"512x512",type:"image/png",purpose:"maskable"}]};}
