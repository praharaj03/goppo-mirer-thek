import { apiError, checkOrigin, requireAdmin, rateLimit, HttpError } from "@/lib/security";
import { Contribution, ShelfRestriction } from "@/lib/community-models";
import { moderationSchema, present } from "@/lib/community";
import { audited } from "@/lib/audit";
import { readJson } from "@/lib/request";
import { connectDB } from "@/lib/db";
export async function GET() {
  try {
    await requireAdmin("moderate");
    await connectDB();
    const rows = await Contribution.find({ $or: [{ status: "pending" }, { "reports.0": { $exists: true } }] })
      .sort({ updatedAt: 1 })
      .limit(100);
    return Response.json(
      rows.map((row) => ({
        ...present(row),
        reports: row.reports.length,
        version: row.updatedAt.toISOString(),
      })),
    );
  } catch (e) {
    return apiError(e);
  }
}
export async function PATCH(request: Request) {
  try {
    checkOrigin(request);
    const actor = await requireAdmin("moderate");
    await rateLimit("moderate:" + actor);
    const { id, status, version } = moderationSchema.parse(await readJson(request));
    const row = await Contribution.findById(id);
    if (!row || (row.kind === "playlist" && status === "published"))
      throw new HttpError(400, "Invalid moderation choice.");
    await audited(actor, "moderate", id, { status: row.status }, { status }, async () => {
      const r = await Contribution.updateOne(
        { _id: id, updatedAt: new Date(version) },
        { $set: { status, reports: [] } },
      );
      if (!r.matchedCount) throw new HttpError(409, "Submission changed. Reload to review the new text.");
      if (row.kind === "playlist" && status === "hidden")
        await ShelfRestriction.updateOne({ id: row.storyId }, { $set: { hidden: true } }, { upsert: true });
    });
    return Response.json({ saved: true });
  } catch (e) {
    return apiError(e);
  }
}
