import { z } from "zod";
const objectId = z.string().regex(/^[a-f\d]{24}$/);
const text = z.string().trim().min(2).max(150);
const body = z.string().trim().min(5).max(2000);
export const contributionSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("review"),
    storyId: z.string().regex(/^[\w-]{11}$/),
    rating: z.number().int().min(1).max(5),
    body,
    spoiler: z.boolean(),
  }),
  z.strictObject({ kind: z.literal("request"), title: text, author: text, genre: text, body }),
  z.strictObject({ kind: z.literal("playlist"), storyId: z.uuid(), body }),
]);
export const actionSchema = z.strictObject({
  id: objectId,
  action: z.enum(["vote", "unvote", "report", "delete"]),
});
export const moderationSchema = z.strictObject({
  id: objectId,
  version: z.iso.datetime(),
  status: z.enum(["published", "hidden", "closed"]),
});
export function requestKey(title: string, author: string) {
  const normalize = (v: string) =>
    v
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}]/gu, "");
  return [normalize(title), normalize(author)].join("/");
}
export function present(
  row: {
    _id: unknown;
    kind: string;
    title?: string;
    author?: string;
    genre?: string;
    body: string;
    rating?: number;
    spoiler?: boolean;
    status: string;
    userId: string;
    votes: string[];
    reports: string[];
    storyId?: string;
  },
  user?: string,
) {
  return {
    id: String(row._id),
    kind: row.kind,
    title: row.title,
    author: row.author,
    genre: row.genre,
    body: row.body,
    rating: row.rating,
    storyId: row.storyId,
    spoiler: row.spoiler,
    status: row.status,
    mine: row.userId === user,
    votes: row.votes.length,
    voted: !!user && row.votes.includes(user),
    reported: !!user && row.reports.includes(user),
  };
}
export type Entry = ReturnType<typeof present>;
