import { fullNames, personName } from "./people";
import type { Story } from "./types";

const clean = (value: string) => value.replace(/\s+/g, " ").trim();
const header = /^(?:Goppo\s*Mir[ -]*er\s*Thek|GMT Shorts)\b/i;
const castHeading = /^(?:(?:directed by and )?starr?ing|voice (?:actors|artists|cast)|cast)\b\s*[:–—-]?\s*/i;
const endCast =
  /^(?:#|https?:|\.{3}|---|mirvana presents|production,|visual production|special thanks|recording studio|song\s*[-:]|music (?:label|direction)|audio (?:adaptation|translation)|directed by|sound recordist|project mentor|lyrics\s*:)/i;

function authorFromLine(line: string) {
  const by = line.match(/^(?:story by|author|written by|writer|original story by)\s*[:–—-]?\s*(.+)$/i);
  if (by) return by[1];
  if (!header.test(line) && !/^[-•] /.test(line) && !/^Episode\s+\d+/i.test(line)) return;
  const possessive = line.match(/(?:based on\s+|[-–—:]\s*)(?:based on\s+)?([\p{L}. ]+?)\s*['’‘]s\b/iu);
  if (possessive) return possessive[1];
  if (/Bibhutibhushan Bandyopadhyays\b/i.test(line)) return "Bibhutibhushan Bandyopadhyay";
}

// Cast rows are role first. A character may contain hyphens or several roles,
// and one line may credit an entire chorus.
export function readCredits(description: string) {
  const artists: string[] = [];
  const authors: string[] = [];
  let fallbackAuthor: string | undefined;
  let inCast = false;
  for (const raw of description.split(/\r?\n/)) {
    const line = clean(raw);
    if (!line) continue;
    const writer = authorFromLine(line);
    if (writer) {
      if (/^written by/i.test(line)) fallbackAuthor = writer;
      else authors.push(clean(writer));
    }
    let names = "";
    if (castHeading.test(line)) {
      inCast = true;
      names = line.replace(castHeading, "");
    } else if (endCast.test(line) || header.test(line)) {
      inCast = false;
      continue;
    } else if (inCast || /^(?:narrated by|narrat(?:or|ion)|storyteller)\s*[:–—-]/i.test(line)) {
      if (/\(as himself\)$/i.test(line)) names = line.replace(/\(as himself\)$/i, "");
      else names = line.match(/^.*(?:[:–—]|\s-|-[ ]|(?<=[a-z])-(?=[A-Z]))\s*(.+)$/)?.[1] || "";
    }
    for (const name of names
      .replace("Rounak Chakroborty Rohan Ali Biswas", "Rounak Chakraborty, Rohan Ali Biswas")
      .split(/[,;&]|\band\b/i)) {
      const value = clean(name);
      if (value && !/[?#:/]/.test(value) && !/^unknown$/i.test(value)) artists.push(value);
    }
  }
  if (!authors.length && fallbackAuthor) authors.push(fallbackAuthor);
  return { authors: fullNames("authors", authors), artists: fullNames("artists", artists) };
}

export function creditedStory(story: Story): Story {
  if (
    story.isShort ||
    story.format === "trailer" ||
    /\b(?:title song|soundtrack|music video|behind[- ]the[- ]scenes)\b/i.test(story.officialTitle)
  )
    return { ...story, author: "Credits in original description", authors: undefined, artists: [] };
  const credits = readCredits(story.description);
  return {
    ...story,
    author: credits.authors[0] || personName("authors", story.author),
    authors: credits.authors.length > 1 ? credits.authors : undefined,
    artists: credits.artists.length ? credits.artists : fullNames("artists", story.artists),
  };
}
