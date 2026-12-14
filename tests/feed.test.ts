import { expect, it } from "vitest";
import { CHANNEL_ID, normalizeStory } from "../src/lib/editorial";
import { mergeFeed } from "../src/lib/youtube-feed";
import { filterStories, rankedUploads, uploadsOfType } from "../src/lib/discovery";

const entry = (id: string, day: string, views?: number, channel = CHANNEL_ID) => `<entry>
<yt:channelId>${channel}</yt:channelId><yt:videoId>${id}</yt:videoId>
<title>Story ${day}</title><published>2026-11-${day}T00:00:00Z</published>
<media:group><media:community><media:starRating count="7"/>${
  views === undefined ? "" : `<media:statistics views="${views}"/>`
}</media:community></media:group>
</entry>`;

it("merges channel uploads without losing editorial fields or inventing likes", () => {
  const result = mergeFeed(
    [normalizeStory("uxHB-fEZqFg", "Original", { duration: 900 })],
    `<feed>${entry("uxHB-fEZqFg", "20", 999)}</feed>`,
  );
  expect(result).toHaveLength(1);
  expect(result[0]).toMatchObject({
    title: "Chiriyakhana",
    duration: 900,
    views: 999,
    likes: null,
    fromFeed: true,
  });
});
it("ranks by public views and publish time independently, excluding unavailable metrics and unrelated uploads", () => {
  const stories = mergeFeed(
    [normalizeStory("ref12345678", "Reference", { publishedAt: "2026-12-01" })],
    `<feed>${entry("aaaaaaaaaaa", "19", 90)}${entry("bbbbbbbbbbb", "20", 13)}${entry(
      "ccccccccccc",
      "21",
    )}${entry("ddddddddddd", "22", 130, "unrelated")}</feed>`,
  );
  expect(rankedUploads(stories, "views").map((s) => s.views)).toEqual([90, 13]);
  expect(rankedUploads(stories, "latest").map((s) => s.id)).toEqual([
    "ccccccccccc",
    "bbbbbbbbbbb",
    "aaaaaaaaaaa",
  ]);
  expect(rankedUploads(stories, "likes")).toHaveLength(0);
});
it("includes full archive records with YouTube timestamps and zero views", () => {
  const story = normalizeStory("abcdefghijk", "Story", {
    publishedAt: "2025-05-03T10:00:00Z",
    fetchedAt: "2026-12-14",
    views: 0,
  });
  expect(rankedUploads([story], "latest")).toEqual([story]);
  expect(rankedUploads([story], "views")).toEqual([story]);
});

it("separates Shorts using the YouTube link even when videos carry the GMT Shorts label", () => {
  const regular = entry("aaaaaaaaaaa", "20", 12).replace(
    "<entry>",
    '<entry><link rel="alternate" href="https://www.youtube.com/watch?v=aaaaaaaaaaa"/>',
  );
  const short = entry("bbbbbbbbbbb", "21", 999).replace(
    "<entry>",
    '<entry><link rel="self" href="other"/><link rel="alternate" href="https://www.youtube.com/shorts/bbbbbbbbbbb"/>',
  );
  const stories = mergeFeed(
    [normalizeStory("aaaaaaaaaaa", "Story #GMTShorts", { duration: 2340, format: "short" })],
    "<feed>" + regular + short + "</feed>",
  );
  expect(uploadsOfType(stories, "videos")).toMatchObject([
    { id: "aaaaaaaaaaa", isShort: false, format: "short" },
  ]);
  expect(filterStories(stories, { upload: "shorts" })).toMatchObject([{ id: "bbbbbbbbbbb", isShort: true }]);
  expect(filterStories(rankedUploads(stories, "views"), { upload: "videos" }).map((s) => s.views)).toEqual([
    12,
  ]);
});
