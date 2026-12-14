import { expect, it } from "vitest";
import { creditedStory, readCredits } from "../src/lib/credits";
import { filterStories } from "../src/lib/discovery";
import { normalizeStory } from "../src/lib/editorial";
import { profileCounts } from "../src/lib/people";
import { podcastTracks } from "../src/lib/podcast";

it("counts the starring block, including chorus, once per upload and ignores production credits", () => {
  const story = creditedStory(
    normalizeStory("abcdefghijk", "A Story By Another Person", {
      description: `Goppo Mir er Thek Episode 12 – Rabindranath Tagore’s 'Story'
Director & Content Head: Godhuli Sharma
Written by – Song Writer
Starring
Narrator & Guide - Mir
Jean-Luc – Anuran Sengupta
Chorus: Rounak Chakroborty, Mir Afsar Ali & Anuran Sengupta
Child - ? (Guess)
Production, Sound Design and Original Music: Music Director
Music Label: Studio`,
    }),
  );
  expect(story.artists).toEqual(["Mir Afsar Ali", "Anuran Sengupta", "Rounak Chakraborty"]);
  expect(story.author).toBe("Rabindranath Tagore");
  const catalog = [
    story,
    story,
    { ...story, id: "other", isShort: true },
    { ...story, id: "trailer", format: "trailer" as const },
  ];
  expect(profileCounts(catalog, "artists").get("Mir Afsar Ali")).toBe(1);
  expect(profileCounts(catalog, "authors").get("Rabindranath Tagore")).toBe(1);
});

it("retains each writer of a collection for both profile counts and filtering", () => {
  const story = creditedStory(
    normalizeStory("abcdefghijk", "Compilation", {
      description:
        "- Taradas Bandopadhyay's 'One'\n- Rabindranath Tagore’s 'Two'\n- Taradas Bandyopadhyay's 'Three'",
    }),
  );
  expect(story.authors).toEqual(["Taradas Bandyopadhyay", "Rabindranath Tagore"]);
  for (const [author, count] of profileCounts([story], "authors")) {
    expect(filterStories([story], { author })).toHaveLength(count);
  }
});

it("handles early separate episode lines, single-line starring and distinct Deep credits", () => {
  expect(
    readCredits("Episode 01 – Rabindranath Tagore’s First\nDirected by and Starring Mir Afsar Ali"),
  ).toEqual({ authors: ["Rabindranath Tagore"], artists: ["Mir Afsar Ali"] });
  expect(readCredits("Starring: Deep, Deep Basu and Deep Kaizar Basu").artists).toEqual([
    "Deepanjan Ghosh",
    "Deep Kaizar Basu",
  ]);
});

it("matches only GMT podcast enclosures and keeps the two episode numbering systems apart", () => {
  const audio = "https://sphinx.acast.com/p/open/s/6aeff31d36841fe014cea4af/e/";
  const episode = (series: string, url: string) => `<item><description>${series} Episode 33</description>
    <itunes:duration>31:30</itunes:duration><enclosure url="${url}"/></item>`;
  const xml = `<rss><channel><title>Goppo Mir-er Thek</title><link>https://www.youtube.com/@realmir</link>
    ${episode("GMT Shorts", audio + "one/media.mp3")}${episode("Goppo Mir er Thek", audio + "two/media.mp3")}
    ${episode("GMT Shorts", "https://example.org/unrelated.mp3")}</channel></rss>`;
  expect(podcastTracks(xml).size).toBe(2);
  expect(podcastTracks(xml).get("gmt shorts:33")).toEqual({ audio: audio + "one/media.mp3", duration: 1890 });
  expect(podcastTracks(xml.replace("@realmir", "@other")).size).toBe(0);
});

it("keeps title songs out of author story counts", () => {
  const song = creditedStory(
    normalizeStory("abcdefghijk", "Story | Title Song", {
      description: "Goppo Mir er Thek Episode 1 – Author’s Story",
    }),
  );
  expect(profileCounts([song], "authors").size).toBe(0);
});
