import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog";
import { catalogGenres } from "@/lib/editorial";
import { publicPages, publicProfiles, siteOrigin } from "@/lib/seo";
import { slugify } from "@/lib/utils";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const catalog = await getCatalog();
  const paths = new Set(Object.keys(publicPages).map(key => "/" + key));
  function add(kind: string, slug: string) {
    if (slug) paths.add(`/${kind}/${encodeURIComponent(slug)}`);
  }
  for (const story of catalog.stories) {
    add("story", story.slug);
    if (story.series) add("series", slugify(story.series));
  }
  for (const series of catalog.resources?.series || []) add("series", series.slug);
  for (const genre of catalogGenres(catalog.resources)) add("genre", genre.slug);
  for (const kind of ["authors", "artists", "characters"] as const) {
    for (const profile of publicProfiles(catalog, kind)) add(kind.slice(0, -1), profile.slug);
  }
  for (const playlist of catalog.playlists) add("playlist", playlist.id);
  return Array.from(paths, path => ({ url: new URL(path, siteOrigin).href }));
}
