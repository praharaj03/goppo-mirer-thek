import type { Metadata, Viewport } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { getCatalog } from "@/lib/catalog";
import { Providers } from "@/components/providers";
import { Shell } from "@/components/shell";
import "./globals.css";
const base=process.env.NEXT_PUBLIC_SITE_URL||"http://localhost:3000";
export const dynamic="force-dynamic";
const baseMetadata: Metadata={metadataBase:new URL(base),title:{default:"Goppo Mir-er Thek — A world within words",template:"%s · Goppo Mir-er Thek"},description:"কিছু ভয়, কিছু রহস্য, কিছু হাসি, কিছু প্রেম — গপ্পো মীরের ঠেক। Discover Bengali audio stories by Mir Afsar Ali in an independent fan-made literary library.",applicationName:"Goppo Mir-er Thek",manifest:"/manifest.webmanifest",icons:{icon:"/icon.svg",apple:"/icon-192.png"},openGraph:{type:"website",locale:"bn_IN",siteName:"Goppo Mir-er Thek",images:[{url:"/images/midnight-mansion.png",width:1536,height:1024,alt:"A world within words"}]},twitter:{card:"summary_large_image"}};
export async function generateMetadata():Promise<Metadata>{const {site}=await getCatalog();const title=site?.title||"Goppo Mir-er Thek";return {...baseMetadata,title:{default:`${title} — A world within words`,template:`%s · ${title}`},alternates:{canonical:"/"}};}
export const viewport:Viewport={width:"device-width",initialScale:1,themeColor:"#111310"};
export default async function RootLayout({children}:{children:React.ReactNode}){
 const catalog=await getCatalog(),authEnabled=Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY&&process.env.CLERK_SECRET_KEY);
 const clientCatalog={...catalog,stories:catalog.stories.map(story=>({...story,description:""}))};
 const content=<Providers catalog={clientCatalog} authEnabled={authEnabled}><Shell authEnabled={authEnabled}>{children}</Shell></Providers>;
 return <html lang="en" suppressHydrationWarning><head><link rel="stylesheet" href="/fonts/fonts.css"/><script dangerouslySetInnerHTML={{__html:"try{document.documentElement.dataset.theme=localStorage.getItem('gmt-theme')||'dark'}catch(e){}"}}/></head><body>{authEnabled?<ClerkProvider>{content}</ClerkProvider>:content}</body></html>;
}
