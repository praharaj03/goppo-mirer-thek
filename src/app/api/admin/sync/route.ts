import { audited } from "@/lib/audit";
import { readJson } from "@/lib/request";
import { syncYouTube } from "@/lib/youtube";
import { apiError, checkOrigin, rateLimit, requireAdmin } from "@/lib/security";
import { z } from "zod";
export const maxDuration = 300;
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const userId = await requireAdmin();
    await rateLimit(`sync:${userId}`, 3, 3600000);
    const body = z
      .object({ mode: z.enum(["full", "incremental"]).default("full") })
      .parse(await readJson(request));
    return Response.json(
      await audited(userId, "sync", body.mode, {}, { status: "requested" }, () => syncYouTube(body.mode)),
    );
  } catch (e) {
    return apiError(e);
  }
}
