import { requireUser, checkOrigin, apiError, rateLimit } from "@/lib/security";
import { Contribution } from "@/lib/community-models";
import { Device } from "@/lib/push";
export async function GET() {
  try {
    const userId = await requireUser();
    await rateLimit("export:" + userId, 5);
    const [submissions, votes, reports, devices] = await Promise.all([
      Contribution.find({ userId }).select("-userId -key -votes -reports -__v").lean(),
      Contribution.distinct("_id", { votes: userId }),
      Contribution.distinct("_id", { reports: userId }),
      Device.find({ userId }).select("createdAt expiresAt -_id").lean(),
    ]);
    return Response.json(
      { submissions, votes, reports, devices },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return apiError(e);
  }
}
export async function DELETE(request: Request) {
  try {
    checkOrigin(request);
    const userId = await requireUser();
    await rateLimit("privacy:" + userId, 5);
    await Device.deleteMany({ userId });
    await Contribution.deleteMany({ userId });
    await Contribution.updateMany(
      { $or: [{ votes: userId }, { reports: userId }] },
      { $pull: { votes: userId, reports: userId } },
    );
    return Response.json({ deleted: true });
  } catch (e) {
    return apiError(e);
  }
}
