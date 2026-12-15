import { getCatalog } from "@/lib/catalog";
import { routeMetadata } from "@/lib/seo";
import { universe } from "@/lib/universe";
import { Universe } from "@/components/universe";
export async function generateMetadata() {
  return routeMetadata(await getCatalog(), ["universe"]);
}
export default async function Page() {
  const { stories } = await getCatalog();
  return (
    <Universe
      nodes={universe(stories)}
      timeline={stories.map(({ id, title, slug, publishedAt, editorialSource, source }) => ({
        id,
        title,
        slug,
        publishedAt,
        source: editorialSource || source,
      }))}
    />
  );
}
