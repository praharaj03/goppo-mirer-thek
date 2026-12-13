import { Home } from "@/components/home";
import { getCatalog } from "@/lib/catalog";
import { routeMetadata } from "@/lib/seo";
export async function generateMetadata() { return routeMetadata(await getCatalog(), []); }
export default function Page(){return <Home/>;}
