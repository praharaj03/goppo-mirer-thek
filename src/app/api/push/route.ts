import { createHash } from "node:crypto";
import { apiError, checkOrigin, requireUser, rateLimit, HttpError } from "@/lib/security";
import { Device, vapid } from "@/lib/push";
import { subscription } from "@/lib/push-schema";
import { readJson } from "@/lib/request";
async function change(request: Request, remove: boolean) {
  try {
    checkOrigin(request);
    const userId = await requireUser();
    await rateLimit("push:" + userId, 10);
    const data = subscription.parse(await readJson(request, 4096));
    const hash = createHash("sha256").update(data.endpoint).digest("hex");
    if (!remove && new URL(request.url).searchParams.get("check") === "1")
      return Response.json({
        registered: !!(await Device.exists({ hash, userId, expiresAt: { $gt: new Date() } })),
      });
    if (remove) await Device.deleteOne({ hash, userId });
    else {
      if (!vapid()) throw new HttpError(503, "Background notifications are unavailable.");
      await Device.updateOne(
        { hash, userId },
        { $set: { subscription: data, since: new Date(), expiresAt: new Date(Date.now() + 90 * 86400000) } },
        { upsert: true },
      );
    }
    return Response.json({ saved: true });
  } catch (e) {
    return apiError(e);
  }
}
export const POST = (request: Request) => change(request, false);
export const DELETE = (request: Request) => change(request, true);
