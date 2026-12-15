import { z } from "zod";
import { readJson } from "@/lib/request";
import { EditorialModel } from "@/lib/models";
import { Revision } from "@/lib/community-models";
import { audited } from "@/lib/audit";
import { apiError, checkOrigin, rateLimit, requireAdmin, HttpError } from "@/lib/security";
import { editorialSchema } from "@/lib/validation";
import { getCatalog } from "@/lib/catalog";
const update = editorialSchema.extend({ review: z.boolean().optional() });
export async function PUT(request: Request) {
  try {
    checkOrigin(request);
    const actor = await requireAdmin("edit");
    await rateLimit("editorial:" + actor);
    const input = z.union([update, z.array(update).min(1).max(25)]).parse(await readJson(request, 256000));
    const rows = Array.isArray(input) ? input : [input];
    const catalog = await getCatalog();
    if (
      new Set(rows.map((r) => r.videoId)).size !== rows.length ||
      rows.some((r) => !catalog.stories.some((s) => s.id === r.videoId))
    )
      throw new HttpError(400, "Select distinct catalog entries.");
    for (const { review, ...metadata } of rows) {
      const { videoId, published } = metadata;
      const stage = published ? "published" : review ? "review" : "draft";
      const old = await EditorialModel.findOne({ videoId }).lean();
      await audited(
        actor,
        "editorial." + stage,
        videoId,
        { published: !!old?.published },
        { published, fields: Object.keys(metadata) },
        async () => {
          if (published)
            await EditorialModel.updateOne(
              { videoId },
              {
                $set: { ...metadata, reviewedBy: actor },
                ...(!metadata.seriesOrder ? { $unset: { seriesOrder: 1 } } : {}),
              },
              { upsert: true, runValidators: true },
            );
          await Revision.create({ videoId, actor, stage, metadata });
        },
      );
    }
    return Response.json({ saved: rows.length });
  } catch (e) {
    return apiError(e);
  }
}
