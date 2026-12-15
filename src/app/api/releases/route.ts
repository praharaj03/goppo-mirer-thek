import { channelEvents } from "@/lib/channel-events";
import { newReleases } from "@/lib/releases";
import { refreshReleases } from "@/lib/youtube";
import { getCatalog } from "@/lib/catalog";

export async function GET(request: Request) {
  await refreshReleases().catch(() => console.warn("Release refresh failed"));
  const catalog = await getCatalog(),
    { releaseVersion } = catalog;
  const since = new URL(request.url).searchParams.get("since");
  return Response.json(
    {
      version: releaseVersion,
      events: since
        ? [...newReleases(catalog, since), ...(await channelEvents(since))].sort((a, b) => b.time - a.time)
        : undefined,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
