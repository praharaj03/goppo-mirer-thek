import { PageCatalog } from "@/components/providers";
import { routeCatalog } from "@/lib/catalog-page";
import { Home } from "@/components/home";
import { getCatalog } from "@/lib/catalog";
import { routeMetadata } from "@/lib/seo";
export async function generateMetadata() { return routeMetadata(await getCatalog(), []); }
export default async function Page(){return <PageCatalog catalog={routeCatalog(await getCatalog(),"home")}><Home/></PageCatalog>;}
