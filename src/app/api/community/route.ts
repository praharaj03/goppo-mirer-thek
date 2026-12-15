import { z } from "zod";
import { connectDB } from "@/lib/db";
import { Contribution } from "@/lib/community-models";
import { actionSchema, contributionSchema, present, requestKey } from "@/lib/community";
import { apiError, HttpError, checkOrigin, rateLimit, requireUser } from "@/lib/security";
import { readJson } from "@/lib/request";
import { getCatalog } from "@/lib/catalog";
import { publicPlaylist } from "@/lib/playlists";
const query = z.object({
  story: z
    .string()
    .regex(/^[\w-]{11}$/)
    .optional(),
  page: z.coerce.number().int().positive().max(1000).default(1),
});
export async function GET(request: Request) {
  try {
    const { story, page } = query.parse(Object.fromEntries(new URL(request.url).searchParams));
    if (!process.env.MONGODB_URI) return Response.json({ entries: [], offline: true });
    const user = await requireUser().catch(() => undefined);
    await connectDB();
    const rows = await Contribution.find({
      ...(story ? { kind: "review", storyId: story } : { kind: "request" }),
      $or: [{ status: "published" }, ...(user ? [{ userId: user }] : [])],
    })
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * 20)
      .limit(21);
    return Response.json({
      entries: rows.slice(0, 20).map((row) => present(row, user)),
      more: rows.length > 20,
    });
  } catch (e) {
    return apiError(e);
  }
}
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const userId = await requireUser();
    await rateLimit("publish:" + userId, 8, 3600000);
    const data = contributionSchema.parse(await readJson(request, 10000));
    let key: string;
    if (data.kind === "request") {
      const identity = requestKey(data.title, data.author);
      if (identity.split("/").some((s) => !s)) throw new HttpError(400, "Include the title and author.");
      key = "request:" + identity;
    } else if (data.kind === "review") {
      if (!(await getCatalog()).stories.some((s) => s.id === data.storyId))
        throw new HttpError(404, "Story not found.");
      key = "review:" + userId + ":" + data.storyId;
    } else {
      if (!(await publicPlaylist(data.storyId))) throw new HttpError(404, "Playlist not found.");
      key = "playlist:" + userId + ":" + data.storyId;
    }
    if (data.kind === "review")
      await Contribution.updateOne(
        { key, userId },
        { $set: { ...data, status: "pending", votes: [], reports: [] } },
        { upsert: true, runValidators: true },
      );
    else await Contribution.create({ ...data, userId, key });
    return Response.json({ saved: true }, { status: 201 });
  } catch (e) {
    if ((e as { code?: number }).code === 11000)
      return apiError(new HttpError(409, "Already submitted. Check the existing suggestions."));
    return apiError(e);
  }
}
export async function PATCH(request: Request) {
  try {
    checkOrigin(request);
    const userId = await requireUser();
    await rateLimit("reactions:" + userId, 30);
    const { id, action } = actionSchema.parse(await readJson(request));
    if (action === "delete") {
      const r = await Contribution.deleteOne({ _id: id, userId });
      if (!r.deletedCount) throw new HttpError(404, "Contribution not found.");
    } else {
      const change =
        action === "unvote"
          ? { $pull: { votes: userId } }
          : action === "vote"
            ? { $addToSet: { votes: userId } }
            : { $addToSet: { reports: userId } };
      const r = await Contribution.updateOne(
        { _id: id, userId: { $ne: userId }, status: "published", kind: { $in: ["review", "request"] } },
        change,
      );
      if (!r.matchedCount) throw new HttpError(404, "Contribution not available.");
    }
    return Response.json({ saved: true });
  } catch (e) {
    return apiError(e);
  }
}
