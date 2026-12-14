import { artwork } from "./images";
import { profileCounts, profileSlug } from "./people";
import type { Metadata } from "next";
import { catalogGenres } from "./editorial";
import type { Catalog } from "./types";
import { slugify } from "./utils";

const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const siteOrigin = new URL(process.env.NEXT_PUBLIC_SITE_URL || (productionHost && `https://${productionHost}`) || "http://localhost:3000").origin;
const brand = "Goppo Mir-er Thek";
const cover = artwork("/images/midnight-mansion.png");

export const publicPages = {
  midnight:["নিশুতি রাতের গল্প · Midnight","Explore Bengali horror and mystery stories with rain ambience and a sleep timer."],
  universe:["Literary Universe · সাহিত্যের জগৎ","Explore the connections between Bengali stories, authors, characters, series and voices."],
  "": ["Bengali Audio Stories · গপ্পো মীরের ঠেক", "কিছু ভয়, কিছু রহস্য, কিছু হাসি, কিছু প্রেম — গপ্পো মীরের ঠেক। Discover Mir Afsar Ali’s Bengali storytelling in an independent fan library."],
  stories: ["All Bengali Audio Stories", "Browse Mir Afsar Ali’s story archive by title, author, genre and listening time."],
  explore: ["Explore Bengali Stories", "Find your next Bengali listen by character, series, voice artist or genre."],
  latest: ["Latest Bengali Story Releases", "Discover recent uploads from Mir Afsar Ali’s storytelling channel."],
  trending: ["Popular Bengali Stories", "Explore Bengali stories ranked by available official YouTube view counts."],
  genres: ["Bengali Story Genres", "Browse Bengali audio stories by genre, from detective fiction and horror to romance."],
  authors: ["Bengali Story Authors", "Find writers credited in the catalog and explore their audio adaptations."],
  artists: ["Bengali Voice Artists", "Meet the credited voices behind the stories and browse their recordings."],
  characters: ["Literary Characters", "Explore Bengali audio stories through the characters who appear in them."],
  playlists: ["Official YouTube Playlists", "Browse playlists from Mir Afsar Ali’s official channel in their original episode order."],
  statistics: ["Story Archive Statistics", "Explore the catalog’s listening time, genres and available channel statistics."],
  calendar: ["Story Release Calendar", "Browse the archive by release date to discover episodes published together."],
  about: ["About the Story Library", "Learn about Mir Afsar Ali and this independent fan-made Bengali storytelling library."],
  contact: ["Contact the Fan Library", "Contact the library team about a story credit, correction or website question."],
  privacy: ["Privacy Policy", "Learn how the library handles listening history, account information and private notes."],
  terms: ["Terms of Use", "Read the terms for using the library and listening through the original YouTube player."],
} as const;

export function publicProfiles(catalog: Catalog, kind: "authors" | "artists" | "characters") {
  const names = new Set(profileCounts(catalog.stories,kind).keys());
  const profiles = new Map((catalog.resources?.[kind] || []).map(p => [p.name, p]));
  for (const name of profiles.keys()) names.add(name);
  return Array.from(names, name => ({ name, slug: profiles.get(name)?.slug || slugify(name), description: profiles.get(name)?.description }));
}

function metadata(catalog: Catalog, path: string, title: string, description: string, image = cover): Metadata {
  const name = catalog.site?.title || brand;
  const fullTitle = `${title} · ${name}`;
  const url = new URL(path, siteOrigin).href;
  const images = [new URL(image, siteOrigin).href];
  return {
    title: { absolute: fullTitle }, description, alternates: { canonical: url },
    openGraph: { type: "website", locale: "en_IN", siteName: name, title: fullTitle, description, url, images },
    twitter: { card: "summary_large_image", title: fullTitle, description, images },
  };
}

export function routeMetadata(catalog: Catalog, path: string[]): Metadata {
  const [route = "", id] = path;
  const url = "/" + path.map(encodeURIComponent).join("/");
  if (path.length <= 1 && Object.hasOwn(publicPages, route)) {
    const [title, description] = publicPages[route as keyof typeof publicPages];
    return metadata(catalog, url, title, description);
  }
  if (path.length === 2) {
    if (route === "story") {
      const story = catalog.stories.find(s => s.slug === id || s.id === id);
      if (story) {
        const byline = story.author && story.author !== "Credits in original description" ? ` by ${story.author}` : "";
        return metadata(catalog, `/story/${encodeURIComponent(story.slug)}`, story.title, story.synopsis || `Listen to ${story.title}${byline} from Mir Afsar Ali’s Bengali storytelling channel.`, story.thumbnail || cover);
      }
    }
    if (route === "genre") {
      const genre = catalogGenres(catalog.resources).find(g => g.slug === id);
      if (genre) return metadata(catalog, url, `${genre.name} Stories`, genre.description || `Explore Bengali ${genre.name.toLowerCase()} stories.`);
    }
    if (route === "author" || route === "artist" || route === "character") {
      const canonical=profileSlug(`${route}s`, id);
      const profile = publicProfiles(catalog, `${route}s`).find(p => p.slug === canonical || slugify(p.name) === canonical);
      if (profile) return metadata(catalog, `/${route}/${encodeURIComponent(profile.slug)}`, profile.name, profile.description || `Discover the Bengali audio stories associated with ${profile.name} in the ${route} directory.`);
    }
    if (route === "series") {
      const name = catalog.resources?.series?.find(s => s.slug === id)?.name || catalog.stories.find(s => s.series && slugify(s.series) === id)?.series;
      if (name) return metadata(catalog, url, name, `Explore the Bengali audio stories in the ${name} series.`);
    }
    if (route === "playlist") {
      const p = catalog.playlists.find(p => p.id === id);
      if (p) return metadata(catalog, url, p.title, p.description || `Listen to ${p.title} in the official playlist order.`, p.thumbnail || cover);
    }
  }
  return { title: path.map(p => p.replaceAll("-", " ")).join(" · "), robots: { index: false, follow: true } };
}
