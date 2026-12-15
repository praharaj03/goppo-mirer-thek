import { it, expect } from "vitest";
import { actionSchema, contributionSchema, present, requestKey } from "../src/lib/community";
import { allows } from "../src/lib/roles";
import { endpoint } from "../src/lib/push-schema";
import { matchingReleases, defaults } from "../src/lib/releases";
import { emptyLibrary } from "../src/lib/store";
import { classify } from "../src/lib/channel-events";
import { CHANNEL_ID } from "../src/lib/editorial";
it("limits each staff role to assigned operations", () => {
  expect(allows("admin", "roles")).toBe(false);
  expect(allows("super_admin", "roles")).toBe(true);
  expect(allows("editor", "edit")).toBe(true);
  expect(allows("editor", "manage")).toBe(false);
  expect(allows("moderator", "moderate")).toBe(true);
  expect(allows("analyst", "analytics")).toBe(true);
  expect(allows("analyst", "moderate")).toBe(false);
  expect(allows("__proto__", "overview")).toBe(false);
});
it("normalizes suggestions but retains Bengali vowel signs", () => {
  expect(requestKey(" ফেলুদা! ", "Ray")).toBe(requestKey("ফেলুদা", "ray"));
  expect(requestKey("ফেলুদা", "Ray")).not.toBe(requestKey("ফেলুদ", "Ray"));
});
it("protects ownership and moderation state from supplied fields", () => {
  const review = { kind: "review", body: "Enjoyed this.", rating: 4, storyId: "abcdefghijk", spoiler: true };
  expect(contributionSchema.safeParse(review).success).toBe(true);
  expect(contributionSchema.safeParse({ ...review, status: "published" }).success).toBe(false);
  expect(actionSchema.safeParse({ id: "a".repeat(24), action: "delete", userId: "other" }).success).toBe(
    false,
  );
  const row = present(
    { ...review, _id: "test", status: "published", votes: ["other"], reports: ["reader"], userId: "author" },
    "reader",
  );
  expect(row).toMatchObject({ votes: 1, reported: true, mine: false });
  for (const prop of ["userId", "reports", "key"]) expect(row).not.toHaveProperty(prop);
});
it("only accepts trusted push services", () => {
  expect(endpoint.safeParse("https://fcm.googleapis.com/fcm/send/test").success).toBe(true);
  for (const url of [
    "https://localhost/test",
    "https://fcm.googleapis.com.invalid/test",
    "http://web.push.apple.com/test",
    "https://user@web.push.apple.com/test",
  ])
    expect(endpoint.safeParse(url).success).toBe(false);
});
it("filters by followed series and deduplicates release keys", () => {
  const data = {
    ...emptyLibrary,
    notifications: true,
    lastSeen: new Date(0).toISOString(),
    alerts: { ...defaults, followedOnly: true },
    followedSeries: ["series"],
    savedAuthors: [],
    savedArtists: [],
  };
  const event = { key: "video:1", title: "Test", label: "Story", href: "/", series: "series", time: 10 };
  const events = [
    event,
    event,
    { ...event, key: "video:2", series: "different" },
    { ...event, key: "live:3", kind: "live" as const },
  ];
  expect(matchingReleases(events, data)).toEqual([event]);
  expect(matchingReleases(events, { ...data, notifications: false })).toEqual([]);
  expect(matchingReleases(events, { ...data, lastSeen: new Date(10).toISOString() })).toEqual([]);
});
it("requires channel membership, public status and format evidence", () => {
  const v = {
    id: "abcdefghijk",
    snippet: {
      channelId: CHANNEL_ID,
      title: "Example",
      publishedAt: "2026-01-01",
      liveBroadcastContent: "none",
    },
    status: { privacyStatus: "public" },
  };
  expect(classify(v, false)).toBeNull();
  expect(classify(v, true)?.kind).toBe("shorts");
  expect(classify({ ...v, status: { privacyStatus: "private" } }, true)).toBeNull();
  expect(classify({ ...v, snippet: { ...v.snippet, liveBroadcastContent: "upcoming" } }, false)?.label).toBe(
    "Upcoming broadcast",
  );
});
