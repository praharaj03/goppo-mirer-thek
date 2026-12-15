import { clerkClient } from "@clerk/nextjs/server";
import { connectDB } from "@/lib/db";
import {
  EditorialModel,
  RateLimitModel,
  SettingsModel,
  SyncLogModel,
  LibraryModel,
  ContactModel,
} from "@/lib/models";
import { Contribution, Revision, Audit } from "@/lib/community-models";
import { apiError, staff, rateLimit } from "@/lib/security";
import { allows } from "@/lib/roles";
import { getCatalog } from "@/lib/catalog";
async function audience() {
  const [users, active, engagement, enabled, catalog] = await Promise.all([
    clerkClient()
      .then((c) => c.users.getUserList({ limit: 1 }))
      .then((r) => r.totalCount)
      .catch(() => null),
    LibraryModel.countDocuments({ updatedAt: { $gte: new Date(Date.now() - 30 * 86400000) } }),
    LibraryModel.aggregate<{ _id: string; seconds: number }>([
      { $match: { "data.consent": true, "data.wrapped": true } },
      { $unwind: "$data.sessions" },
      { $group: { _id: "$data.sessions.id", seconds: { $sum: "$data.sessions.seconds" } } },
      { $sort: { seconds: -1 } },
    ]).option({ maxTimeMS: 5000 }),
    LibraryModel.countDocuments({ "data.consent": true, "data.wrapped": true }),
    getCatalog(),
  ]);
  const stories = new Map(catalog.stories.map((s) => [s.id, s]));
  const genres = new Map<string, number>();
  const popular = engagement.flatMap((r) => {
    const story = stories.get(r._id);
    if (!story) return [];
    for (const genre of story.genres) genres.set(genre, (genres.get(genre) || 0) + r.seconds);
    return [[story.title, r.seconds] as const];
  });
  return {
    users,
    active,
    enabled,
    popular: popular.slice(0, 10),
    genres: [...genres].sort((a, b) => b[1] - a[1]).slice(0, 10),
  };
}
export async function GET() {
  try {
    const { userId, role } = await staff();
    await connectDB();
    await rateLimit("dashboard:" + userId, 30);
    const manage = allows(role, "manage"),
      edit = allows(role, "edit"),
      moderate = allows(role, "moderate");
    const [logs, metadata, settings, quota, revisions, audit, insights, pending, reports] = await Promise.all(
      [
        manage ? SyncLogModel.find().sort({ startedAt: -1 }).limit(20).lean() : [],
        edit ? EditorialModel.find().select("-reviewedBy").lean() : [],
        manage
          ? SettingsModel.find({
              key: {
                $in: [
                  "homepage",
                  "site",
                  "lastFullSync",
                  "lastIncrementalSync",
                  "lastSuccessfulSync",
                  "lastReleaseCheck",
                  "pushDelivery",
                ],
              },
            }).lean()
          : [],
        manage
          ? RateLimitModel.findOne({ key: "youtube:" + new Date().toISOString().slice(0, 10) }).lean()
          : null,
        edit ? Revision.find().sort({ createdAt: -1 }).limit(100).lean() : [],
        manage ? Audit.find().sort({ createdAt: -1 }).limit(50).lean() : [],
        allows(role, "analytics") ? audience() : null,
        moderate
          ? Contribution.countDocuments({ $or: [{ status: "pending" }, { "reports.0": { $exists: true } }] })
          : null,
        moderate ? ContactModel.countDocuments({ status: { $ne: "resolved" } }) : null,
      ],
    );
    return Response.json(
      {
        role,
        logs,
        metadata,
        settings,
        apiCalls: quota?.count || 0,
        budget: Number(process.env.YOUTUBE_DAILY_REQUEST_LIMIT || 8000),
        revisions,
        audit,
        insights,
        pending,
        reports,
        services: manage
          ? {
              database: "Connected",
              youtube: process.env.YOUTUBE_API_KEY ? "Configured" : "Off",
              push:
                process.env.VAPID_PRIVATE_KEY &&
                process.env.VAPID_SUBJECT &&
                process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
                  ? "Configured"
                  : "Off",
              catalog: (await getCatalog()).source,
            }
          : null,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return apiError(e);
  }
}
