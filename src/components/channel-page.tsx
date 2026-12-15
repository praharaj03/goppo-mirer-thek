import { notFound } from "next/navigation";
import { PageHeading } from "./shared";
import { channelEvents } from "@/lib/channel-events";
import { getCatalog } from "@/lib/catalog";
export async function ChannelPage({ kind }: { kind: "shorts" | "live" | "posts" }) {
  if (process.env.GMT_CHANNEL_EXTRAS !== "true") notFound();
  const items =
    kind === "posts"
      ? ((await getCatalog()).resources?.announcements || []).map((p) => ({
          id: p.slug,
          title: p.name,
          url: p.source,
          label: "Announcement",
        }))
      : (await channelEvents())
          .filter((e) => e.kind === kind)
          .map((e) => ({
            id: e.videoId,
            title: e.title,
            url: "https://www.youtube.com/watch?v=" + e.videoId,
            label: e.label + (e.scheduled ? " · " + new Date(e.scheduled).toUTCString() : ""),
          }));
  return (
    <>
      <PageHeading
        eyebrow="FROM THE CHANNEL"
        title={kind === "posts" ? "Announcements" : kind === "shorts" ? "Shorts" : "Live and upcoming"}
        description="Visit the original source for playback and updates."
      />
      {items.length ? (
        items.map((item) => (
          <article className="panel" key={item.id} id={item.id}>
            <small>{item.label}</small>
            <h2>
              <a href={item.url} rel="noreferrer" target="_blank">
                {item.title}
              </a>
            </h2>
          </article>
        ))
      ) : (
        <p>No verified updates available.</p>
      )}
    </>
  );
}
