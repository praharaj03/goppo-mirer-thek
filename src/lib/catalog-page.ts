import { shelfStories } from "./shelves";
import { filterStories, rankedUploads, type StoryFilters } from "./discovery";
import { storyAuthors } from "./people";
import type { Catalog, Story } from "./types";

export const compact = (s: Story): Story => ({ ...s, description: "" });
export function searchPage(
  stories: Story[],
  filters: StoryFilters,
  page = 1,
  limit = 24,
  ranking?: "views" | "latest",
  ids?: string[],
) {
  const all = ranking ? rankedUploads(stories, ranking) : stories;
  const selected = new Set(ids);
  const results = filterStories(all, filters)
    .filter((s) => !ids || selected.has(s.id) !== (filters.status === "unfinished"))
    .filter((s) =>
      filters.sort === "views" || filters.sort === "likes" || filters.sort === "comments"
        ? s[filters.sort] != null
        : true,
    );
  return {
    stories: results.slice((page - 1) * limit, page * limit).map(compact),
    queue: results.map((s) => s.id),
    total: results.length,
  };
}
export function facets(stories: Story[]) {
  const unique = (values: (string | undefined)[]) =>
    [...new Set(values.filter((s): s is string => !!s))].sort();
  return {
    author: unique(stories.flatMap(storyAuthors)),
    artist: unique(stories.flatMap((s) => s.artists)),
    character: unique(stories.map((s) => s.character)),
    series: unique(stories.map((s) => s.series)),
    year: unique(stories.map((s) => s.publishedAt.slice(0, 4))).reverse(),
  };
}
export function shellCatalog(c: Catalog): Catalog {
  // Playback resolves from the visible route or an explicit, bounded queue lookup.
  return {
    channel: c.channel,
    lastSync: c.lastSync,
    releaseVersion: c.releaseVersion,
    source: c.source,
    playlists: [],
    stories: [],
  };
}
export function routeCatalog(c: Catalog, route: string, id?: string, query: StoryFilters = {}): Catalog {
  let stories: Story[] = [];
  let search: Catalog["search"];
  if (["explore", "search", "stories", "trending", "latest", "genre"].includes(route)) {
    const ranking = route === "latest" ? "latest" : route === "trending" ? "views" : undefined;
    const filters: StoryFilters = {
      ...query,
      ...(route === "genre" ? { genre: id } : {}),
      ...(ranking === "views" ? { sort: query.sort || "views" } : {}),
    };
    const result = searchPage(c.stories, filters, 1, 24, ranking);
    stories = result.stories;
    search = {
      queue: result.queue,
      total: result.total,
      options: facets(ranking ? rankedUploads(c.stories, ranking) : c.stories),
    };
  } else if (route === "story") {
    const story = c.stories.find((s) => s.slug === id || s.id === id);
    if (story) {
      const related = c.stories
        .filter(
          (s) =>
            s.id !== story.id &&
            (s.author === story.author ||
              (story.character && story.character === s.character) ||
              s.genres.some((g) => story.genres.includes(g))),
        )
        .slice(0, 8);
      stories = c.stories.filter(
        (s) => s === story || related.includes(s) || (story.series && s.series === story.series),
      );
    }
  } else if (["library", "playlist", "calendar", "statistics", "admin"].includes(route)) stories = c.stories;
  else if (route === "home") stories = shelfStories(c);
  else if (
    [
      "author",
      "authors",
      "artist",
      "artists",
      "character",
      "characters",
      "series",
      "surprise",
      "midnight",
      "universe",
    ].includes(route)
  )
    stories = c.stories;
  const playlists = ["playlist", "playlists", "library", "statistics", "admin"].includes(route)
    ? c.playlists
    : [];
  const resources = Object.fromEntries(
    Object.entries(c.resources || {}).filter(
      ([key]) =>
        key === "genres" ||
        key === route ||
        key === route + "s" ||
        route === "admin" ||
        (route === "home" && key === "announcements"),
    ),
  );
  return { ...c, resources, playlists, stories: stories.map(compact), search };
}
