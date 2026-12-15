import { audited } from "@/lib/audit";
import { readJson } from "@/lib/request";
import { SettingsModel } from "@/lib/models";
import { apiError, checkOrigin, rateLimit, requireAdmin } from "@/lib/security";
import { z } from "zod";
export async function PUT(request: Request) {
  try {
    checkOrigin(request);
    const userId = await requireAdmin();
    await rateLimit(`settings:${userId}`);
    const body = z
      .object({
        key: z.enum(["site", "homepage"]),
        value: z.object({
          title: z.string().max(150).optional(),
          tagline: z.string().max(300).optional(),
          featuredVideoId: z
            .string()
            .regex(/^[\w-]{11}$/)
            .optional(),
          announcement: z.string().max(500).optional(),
          syncIntervalHours: z.number().int().min(1).max(168).optional(),
          contactEmail: z.email().optional(),
        }),
      })
      .parse(await readJson(request));
    const current = await SettingsModel.findOne({ key: body.key }).lean();
    await audited(
      userId,
      "settings",
      body.key,
      { fields: Object.keys(current?.value || {}) },
      { fields: Object.keys(body.value) },
      async () =>
        SettingsModel.updateOne({ key: body.key }, { $set: { value: body.value } }, { upsert: true }),
    );
    return Response.json({ saved: true });
  } catch (e) {
    return apiError(e);
  }
}
