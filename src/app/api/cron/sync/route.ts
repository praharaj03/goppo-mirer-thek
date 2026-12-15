import { getCatalog, invalidateCatalog } from "@/lib/catalog";
import { deliver, vapid } from "@/lib/push";
import { channelEvents } from "@/lib/channel-events";
import { newReleases } from "@/lib/releases";
import { dueMode } from "@/lib/lease";
import { timingSafeEqual } from "node:crypto";
import { syncYouTube } from "@/lib/youtube";
import { apiError, HttpError } from "@/lib/security";
import { connectDB } from "@/lib/db";
import { SettingsModel } from "@/lib/models";
export const maxDuration = 300;
export async function GET(request: Request) {
  try {
    const secret = process.env.CRON_SECRET;
    if (!secret || secret.length < 32)
      throw new HttpError(503, "Set a CRON_SECRET with at least 32 characters.");
    const actual = Buffer.from(request.headers.get("authorization") || ""),
      expected = Buffer.from(`Bearer ${secret}`);
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
      throw new HttpError(401, "Unauthorized.");
    await connectDB();
    const settings = await SettingsModel.findOne({ key: "site" }).lean();
    const last = await SettingsModel.findOne({ key: "lastFullSync" }).lean();
    const hours = settings?.value?.syncIntervalHours || Number(process.env.SYNC_INTERVAL_HOURS || 24);
    const mode =
      new URL(request.url).pathname.endsWith("/incremental") ||
      new URL(request.url).searchParams.get("mode") === "incremental"
        ? "incremental"
        : dueMode(last?.value, hours);
    const result = await syncYouTube(mode);
    invalidateCatalog();
    if (vapid()) {
      const since = new Date(Date.now() - 48 * 3600000).toISOString();
      try {
        const catalog = await getCatalog();
        if (catalog.source === "youtube-api")
          await deliver(
            [...newReleases(catalog, since), ...(await channelEvents(since))].sort((a, b) => b.time - a.time),
          );
      } catch {
        console.warn("Background release delivery failed.");
      }
    }
    return Response.json(result);
  } catch (e) {
    return apiError(e);
  }
}
