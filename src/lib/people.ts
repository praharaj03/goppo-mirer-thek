import type { Story } from "./types";
import { slugify } from "./utils";

// Short billing names in the GMT reference catalog, matched to episode credits.
const artists: Record<string, string> = {
  Mir: "Mir Afsar Ali",
  "Pekhom (Arusha Ghosh)": "Arusha Ghosh (Pekhom)",
  "Altamash Hamid(Alto)": "Altamash Hamid (Alto)",
  "Rounak Chakrabarty": "Rounak Chakraborty",
  "Soumen Chakroborty": "Soumen Chakraborty",
  "Nil Chakroborty": "Nil Chakraborty",
  "Deep Basu": "Deep Kaizar Basu",
  "Shankari Prasad Mitra": "Sankari Prasad Mittra",
  "Sankari Prasad Mitra": "Sankari Prasad Mittra",
  "Sankari Prasad Mittraa": "Sankari Prasad Mittra",
  "Rounak Chakroborty": "Rounak Chakraborty",
  "Dipankar Chakrabarty": "Dipankar Chakraborty",
  "Dipankar Chakroborty": "Dipankar Chakraborty",
  "Maitreyee Dey": "Maitrayee Dey",
  "Shovan kamila": "Shovan Kamila",
  Anujoy: "Anujoy Chattopadhyay",
  Rituparna: "Rituparna Mondal",
  Sankari: "Sankari Prasad Mittra",
  Anuran: "Anuran Sengupta",
  Papiya: "Papiya Rai Chakraborty",
  Shovan: "Shovan Kamila",
  Rounak: "Rounak Chakraborty",
  Deep: "Deepanjan Ghosh",
  "Deep Kaizar": "Deep Kaizar Basu",
  Aikayan: "Aikayan Chatterjee",
  Rajat: "Rajat Ganguly",
  Sudip: "Sudip Mukherjee",
  Gourab: "Gourab Tapadar",
  Dibyendu: "Dibyendu Dutta",
  Satyam: "Satyam Bhattacharya",
  Maitrayee: "Maitrayee Dey",
  Dipankar: "Dipankar Chakraborty",
  Durbar: "Durbar Sharma",
  Godhuli: "Godhuli Sharma",
  Argha: "Argha Malya Maity",
  Saoli: "Saoli Chattopadhyay",
  Sumit: "Sumit Samadder",
};
const authors: Record<string, string> = {
  "Sir Arthur Conan Doyle": "Arthur Conan Doyle",
  "Sharadindu Bandopadhyay": "Sharadindu Bandyopadhyay",
  "Rajasekhar Basu": "Rajshekhar Basu (Parashuram)",
  "Bibhutibhuson Bandopadhyay": "Bibhutibhushan Bandyopadhyay",
  "Sir Arthur Ignatius Conan Doyle": "Arthur Conan Doyle",
  "Bishwakabi Rabindranath Tagore": "Rabindranath Tagore",
  "Rabindra Nath Tagore": "Rabindranath Tagore",
  "Hemendra Kumar Roy": "Hemendra Kumar Ray",
  "Panchkori Dey": "Panchkari Dey",
  "Saratchandra Chattopadhyay": "Sarat Chandra Chattopadhyay",
  "Tathagata Bandopadhyay": "Tathagata Banerjee",
  "Rajshekhar Basu": "Rajshekhar Basu (Parashuram)",
  "Bibhutibhusan Bandopadhyay": "Bibhutibhushan Bandyopadhyay",
  "Bibhutibhushan Bandopadhyay": "Bibhutibhushan Bandyopadhyay",
  "Taradas Bandopadhyay": "Taradas Bandyopadhyay",
};

export function personName(kind: string, name: string) {
  const aliases = kind === "artists" ? artists : kind === "authors" ? authors : null;
  if (!aliases) return name;
  const clean = name.trim();
  if (kind === "artists" && /^(mir|mir afsar ali)$/i.test(clean)) return "Mir Afsar Ali";
  return Object.hasOwn(aliases, clean) ? aliases[clean] : clean;
}

export function fullNames(kind: string, names: string[]) {
  return [...new Set(names.map((name) => personName(kind, name)))];
}

export function profileSlug(kind: string, slug: string) {
  const aliases = kind === "artists" ? artists : kind === "authors" ? authors : {};
  const alias = Object.keys(aliases).find((key) => slugify(key) === slug);
  return alias ? slugify(aliases[alias]) : slug;
}

export function storyAuthors(story: Story): string[] {
  return story.authors?.length
    ? story.authors
    : story.author && story.author !== "Credits in original description"
    ? [story.author]
    : [];
}

export function profileCounts(stories: Story[], kind: "authors" | "artists" | "characters") {
  const counts = new Map<string, number>();
  const seen = new Set<string>();
  for (const story of stories) {
    if (story.isShort || story.format === "trailer" || seen.has(story.id)) continue;
    seen.add(story.id);
    const names =
      kind === "artists"
        ? story.artists
        : kind === "authors"
        ? storyAuthors(story)
        : story.character
        ? [story.character]
        : [];
    for (const name of new Set(names)) counts.set(name, (counts.get(name) || 0) + 1);
  }
  return counts;
}
