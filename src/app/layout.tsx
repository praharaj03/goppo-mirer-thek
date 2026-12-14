import { headers } from "next/headers";
import { artwork,imageOrigin } from "@/lib/images";
import type { Metadata, Viewport } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { shellCatalog } from "@/lib/catalog-page";
import { getCatalog } from "@/lib/catalog";
import { Providers } from "@/components/providers";
import { Shell } from "@/components/shell";
import "./globals.css";
import "./listening.css";
import { siteOrigin } from "@/lib/seo";
export const dynamic="force-dynamic";
export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: { default: "Goppo Mir-er Thek", template: "%s · Goppo Mir-er Thek" },
  applicationName: "Goppo Mir-er Thek", manifest: "/manifest.webmanifest",
  icons: { icon: artwork("/icon.svg"), apple: artwork("/icon-192.png") },
  ...(process.env.VERCEL_ENV === "preview" ? { robots: { index: false, follow: false } } : {}),
};
export const viewport:Viewport={width:"device-width",initialScale:1,themeColor:"#121212"};
export default async function RootLayout({children}:{children:React.ReactNode}){
 const nonce=(await headers()).get("x-nonce") ?? undefined;
 const catalog=await getCatalog(),authEnabled=Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY&&process.env.CLERK_SECRET_KEY);
 const clientCatalog=shellCatalog(catalog);
 const content=<Providers catalog={clientCatalog} authEnabled={authEnabled}><Shell authEnabled={authEnabled}>{children}</Shell></Providers>;
 return <html lang="en" suppressHydrationWarning><head><link rel="preconnect" href={imageOrigin}/><link rel="preconnect" href="https://i.ytimg.com"/><link rel="stylesheet" href="/fonts/fonts.css"/><script nonce={nonce} dangerouslySetInnerHTML={{__html:"try{document.documentElement.dataset.theme=localStorage.getItem('gmt-theme')||'dark'}catch(e){}"}}/></head><body>{authEnabled?<ClerkProvider dynamic nonce={nonce} signInUrl="/sign-in" signUpUrl="/sign-up">{content}</ClerkProvider>:content}</body></html>;
}
