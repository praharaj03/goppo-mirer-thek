import { getCatalog } from "@/lib/catalog";
import { filterStories } from "@/lib/discovery";
export async function GET(request: Request) {
  const url = new URL(request.url), catalog = await getCatalog();
  const page = Math.max(1, Math.min(1000, Number(url.searchParams.get("page")) || 1));
  const limit = Math.max(1, Math.min(100, Number(url.searchParams.get("limit")) || 24));
  const stories = filterStories(catalog.stories, Object.fromEntries(url.searchParams));
  return Response.json({ ...catalog, stories: stories.slice((page-1)*limit,page*limit), total: stories.length, page, pages: Math.ceil(stories.length/limit) }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
}
