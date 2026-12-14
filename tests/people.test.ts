import { expect, it } from "vitest";
import { artwork, imageOrigin } from "../src/lib/images";
import portraits from "../src/data/portraits.json";
import { fullNames, profileSlug } from "../src/lib/people";
import { filterStories } from "../src/lib/discovery";
import { normalizeStory } from "../src/lib/editorial";

it("merges alternate Mir credits while keeping distinct voice artists separate", () => {
  const artists = fullNames("artists", ["Mir", "Mir Afsar Ali", "mir", "Deep", "Deep Kaizar"]);
  expect(artists).toEqual(["Mir Afsar Ali", "Deepanjan Ghosh", "Deep Kaizar Basu"]);
  expect(profileSlug("artists","mir")).toBe("mir-afsar-ali");
  expect(profileSlug("characters","mir")).toBe("mir");
  const story = normalizeStory("abcdefghijk", "Story", {artists});
  expect(filterStories([story],{artist:"Mir"})).toEqual([story]);
});

it("keeps a distinct Blob portrait for every pictured profile", () => {
  const sources = Object.values(portraits).map(p => p.src);
  expect(new Set(sources).size).toBe(sources.length);
  for (const src of sources) {
    expect(src).toMatch(/^\/images\/people\/[\w-]+\.(?:jpg|png|webp|avif)$/);
    expect(artwork(src)).toBe(imageOrigin + src);
  }
});
