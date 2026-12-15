"use client";
import { useEffect, useState } from "react";
import Link from "./ui/navigation-link";
import type { PersonalPlaylist, Story } from "@/lib/types";
import { ListMusic } from "lucide-react";
import { PlaylistFavorite } from "./playlist-favorite";
export function ShelfCover({ item, stories }: { item: PersonalPlaylist; stories: Story[] }) {
  const story = stories.find((s) => s.id === item.coverId && item.storyIds.includes(s.id));
  return (
    <Link href={"/playlist/" + item.id} className="playlist-cover" aria-label={item.name}>
      {story ? (
        <img
          alt=""
          loading="lazy"
          src={story.thumbnail}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      ) : (
        <ListMusic />
      )}
    </Link>
  );
}
export function PublicShelves({ stories }: { stories: Story[] }) {
  const [rows, set] = useState<PersonalPlaylist[]>([]);
  useEffect(() => {
    fetch("/api/playlists", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then(set)
      .catch(() => {});
  }, []);
  if (!rows.length) return null;
  return (
    <section className="panel">
      <h2>Discover listener shelves</h2>
      <div className="directory-grid">
        {rows.map((p) => (
          <article className="playlist-card" key={p.id}>
            <ShelfCover item={p} stories={stories} />
            <div className="playlist-card-body">
              <h3>{p.name}</h3>
              <p>{p.description}</p>
              <PlaylistFavorite id={p.id} name={p.name} />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
