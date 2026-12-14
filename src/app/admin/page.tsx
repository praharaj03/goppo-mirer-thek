import { requireAdmin,HttpError } from "@/lib/security";
import { AdminAccess } from "@/components/admin-access";
import { PageCatalog } from "@/components/providers";
import { getCatalog } from "@/lib/catalog";
import { routeCatalog } from "@/lib/catalog-page";
import dynamic from "next/dynamic";
const Admin=dynamic(()=>import("@/components/admin").then(m=>m.Admin));
export const metadata={title:"Administration",robots:{index:false,follow:false}};
export default async function AdminPage(){
 try{await requireAdmin("overview")}catch(e){
   return <AdminAccess authEnabled={!!(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY&&process.env.CLERK_SECRET_KEY)} message={e instanceof HttpError?e.message:"Administrator sign-in and database configuration are required."}/>;
 }
 return <PageCatalog catalog={routeCatalog(await getCatalog(),"admin")}><Admin/></PageCatalog>;
}
