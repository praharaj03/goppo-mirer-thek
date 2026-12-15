import { getCatalog } from "@/lib/catalog";
import { routeMetadata } from "@/lib/seo";
import { compact } from "@/lib/catalog-page";
import { Midnight } from "@/components/midnight";
import { PageCatalog } from "@/components/providers";
export async function generateMetadata() {
  return routeMetadata(await getCatalog(), ["midnight"]);
}
export default async function Page() {
  const catalog = await getCatalog();
  const stories = catalog.stories
    .filter((s) => s.genres.some((g) => ["horror", "mystery", "supernatural"].includes(g)))
    .map(compact);
  return (
    <PageCatalog
      catalog={{
        channel: catalog.channel,
        source: catalog.source,
        lastSync: catalog.lastSync,
        stories,
        playlists: [],
      }}
    >
      <Midnight />
    </PageCatalog>
  );
}
