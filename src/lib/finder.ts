import { aliases, filterStories, type StoryFilters } from "./discovery";
import { authorBn, genres } from "./editorial";
import { storyAuthors } from "./people";
import type { Story } from "./types";

const concepts: Record<string, string[]> = {
  ...aliases,
  horror: [
    "ভৌতিক",
    "voutik",
    "bhoutik",
    "ভয়",
    "ভূত",
    "bhoutik",
    "bhoy",
    "bhoot",
    "bhuter",
    "scary",
    "spooky",
    "ghost",
    "haunted",
    "horror",
  ],
  mystery: ["রহস্য", "রহস্যময়", "rohosyo", "rahasya", "mysterious", "mystery"],
  detective: ["গোয়েন্দা", "goyenda", "goenda", "sleuth", "detective"],
  mansion: ["বাড়ি", "রাজবাড়ি", "zamindar", "rajbari", "mansion", "estate", "প্রাসাদ"],
  romance: ["প্রেম", "romantic", "love", "prem"],
  comedy: ["হাসি", "funny", "humour", "hasir"],
  mir: ["মীর", "mir"],
  feluda: ["ফেলুদা", "feluda"],
};
const norm = (s: string) =>
  s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 2534));
const words = (s: string) => norm(s).match(/[\p{L}\p{N}\p{M}]+/gu) || [];
const skip = new Set(
  words(
    "i me a an some something find tell recommend within under than less hour hours minute minutes min mins by with is about old involving er best golpo golpa গল্প একটা এমন বলো যেটা এক ঘণ্টার ঘন্টার মধ্যে শেষ হবে মিনিট ঘন্টা ঘণ্টা stories story narrated narration please for my similar to last listened like",
  ),
);
function near(a: string, b: string) {
  if (a === b) return true;
  if (a.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  if (a.length > b.length) [a, b] = [b, a];
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.length !== b.length
    ? a.slice(i) === b.slice(i + 1)
    : a.slice(i + 1) === b.slice(i + 1) ||
        (a.slice(i, i + 2) ===
          b
            .slice(i, i + 2)
            .split("")
            .reverse()
            .join("") &&
          a.slice(i + 2) === b.slice(i + 2));
}
export function shared(a: Story, b: Story) {
  return [
    a.series && a.series === b.series ? a.series : null,
    a.character && a.character === b.character ? a.character : null,
    ...storyAuthors(a).filter((n) => storyAuthors(b).includes(n)),
    ...a.genres.filter((n) => b.genres.includes(n)),
    ...a.artists.filter((n) => b.artists.includes(n)),
  ].filter((s): s is string => !!s);
}
export function findStories(
  stories: Story[],
  input: string,
  filters: StoryFilters = {},
  seed?: Story,
  similarity = new Map<string, number>(),
) {
  const q = norm(input),
    time = q.match(/(\d+|one|এক)\s*(hours?|hrs?|ঘণ্টা|ঘন্টা|minutes?|mins?|মিনিট)/);
  const limit = time ? (Number(time[1]) || 1) * (/^(h|ঘ)/.test(time[2]) ? 3600 : 60) : 0;
  const terms = words(q.replace(time?.[0] || "", ""))
    .filter((w) => !skip.has(w))
    .slice(0, 16);
  const keys = terms.map(
    (w) => Object.keys(concepts).find((k) => near(w, k) || concepts[k].some((t) => near(w, norm(t)))) || w,
  );
  const contextual = /similar|last listened|মতো|মতন/.test(q);
  if (contextual && !seed) return [];
  return filterStories(stories, { ...filters, q: "" })
    .flatMap((s) => {
      if (
        s.format === "trailer" ||
        s.format === "announcement" ||
        (limit && (!s.duration || s.duration > limit || (/under|less than/.test(q) && s.duration === limit)))
      )
        return [];
      if (contextual && seed?.id === s.id) return [];
      const authors = storyAuthors(s);
      const bio = [
        s.title,
        s.titleBn,
        s.character,
        s.series,
        ...authors,
        ...authors.map((a) => authorBn[a]),
        ...s.artists,
        ...s.genres,
        s.synopsis,
        s.officialTitle,
      ].join(" ");
      const tokens = new Set(words(bio));
      const matches = keys.filter((k) =>
        (Object.hasOwn(concepts, k) ? [k, ...concepts[k]] : [k]).some(
          (v) => tokens.has(norm(v)) || [...tokens].some((w) => near(norm(v), w)),
        ),
      );
      const related = contextual && seed ? shared(s, seed) : [];
      if (contextual && !related.length) return [];
      if (
        keys.some(
          (k) =>
            (["mir", "feluda", "taranath", "byomkesh", "sherlock", "mansion"].includes(k) ||
              genres.some((g) => g.slug === k)) &&
            !matches.includes(k),
        )
      )
        return [];
      if (keys.includes("mir") && !s.artists.some((a) => /^mir\b/i.test(a))) return [];
      const vector = similarity.get(s.id) || 0;
      if (!matches.length && !related.length && !limit && vector < 0.5) return [];
      if (keys.length && !matches.length && vector < 0.5) return [];
      const why = [...new Set([...matches, ...related])].slice(0, 4);
      if (limit) why.push(Math.ceil(s.duration / 60) + " min");
      if (!why.length) why.push("Similar editorial synopsis");
      return [
        {
          id: s.id,
          title: s.title,
          slug: s.slug,
          why: why.join(" · "),
          score: matches.length * 2 + related.length + vector,
        },
      ];
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
}
