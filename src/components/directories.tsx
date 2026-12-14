"use client";
import {requireLibrary} from "@/lib/store";
import { profileCounts } from "@/lib/people";
import { GenreMark } from "./genre-mark";
import Link from "@/components/ui/navigation-link";
import Image from "next/image";
import { BookOpen, Ghost, Heart, ListMusic, Mic2, ScanFace, Users } from "lucide-react";
import { useCatalog } from "./providers";
import { authorBn, catalogGenres, genres } from "@/lib/editorial";
import { slugify } from "@/lib/utils";
import { toast } from "sonner";
import { useLibrary } from "@/lib/store";
import { PageHeading, EmptyState } from "./shared";
import { PersonPortrait, portraitFor } from "./portrait";
import { Explorer } from "./explorer";
import { PlaylistFavorite } from "./playlist-favorite";
export function GenreDirectory() {
  const { resources } = useCatalog();
  const availableGenres = catalogGenres(resources);
  return (
    <>
      <PageHeading
        eyebrow="SIXTEEN DOORS. COUNTLESS WORLDS."
        title="Where will a story take you?"
        description="From the deliciously unsettling to the beautifully familiar. Choose a corner of the library."
      />
      <div className="directory-grid genre-directory">
        {availableGenres.map((g) => {
          return (
            <Link
              href={`/genre/${g.slug}`}
              key={g.slug}
              className="genre-tile"
              style={{ "--genre-color": g.color } as React.CSSProperties}
            >
              <GenreMark slug={g.slug} />
              <div>
                {g.bn ? <span lang="bn">{g.bn}</span> : null}
                <h3>{g.name}</h3>
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
export function Directory({ kind, slug }: { kind: "authors" | "artists" | "characters"; slug?: string }) {
  const { stories, resources } = useCatalog(),
    data = useLibrary((s) => s.data),
    toggle = useLibrary((s) => s.toggle);
  const counts = profileCounts(stories, kind);
  const names = [...counts.keys()];
  for (const profile of resources?.[kind] || []) if (!names.includes(profile.name)) names.push(profile.name);
  const byName = new Map((resources?.[kind] || []).map((p) => [p.name, p]));
  const selected = resources?.[kind]?.find((p) => p.slug === slug);
  const name = slug ? selected?.name || names.find((n) => slugify(n) === slug) : null;
  const profile = selected || (name ? byName.get(name) : undefined);
  const portraitSource = name ? portraitFor(name)?.source : undefined;
  const pictured = (name: string) => Boolean(portraitFor(name) || byName.get(name)?.image);
  if (kind !== "characters") names.sort((a, b) => Number(pictured(b)) - Number(pictured(a)));
  if (slug && name) {
    return (
      <>
        {kind !== "characters" ? (
          <div className="profile-header">
            <PersonPortrait name={name} artist={kind === "artists"} image={profile?.image} />
            <div>
              <div className="eyebrow">
                {kind === "authors" ? "THE MINDS BEHIND THE MAGIC" : "THE VOICES THAT FEEL LIKE HOME"}
              </div>
              <h1>{name}</h1>
              {authorBn[name] ? <p lang="bn">{authorBn[name]}</p> : null}
              {portraitSource && (
                <a className="portrait-source" href={portraitSource} target="_blank" rel="noreferrer">
                  Portrait source
                </a>
              )}
            </div>
            <button
              className="button button-outline button-sm"
              style={{ marginLeft: "auto" }}
              onClick={() => {
                if(!requireLibrary())return;
                toggle(kind === "authors" ? "savedAuthors" : "savedArtists", name);
                toast.success("Your followed profiles have been updated.");
              }}
            >
              <Heart
                size={15}
                fill={
                  (kind === "authors" ? data.savedAuthors : data.savedArtists).includes(name)
                    ? "currentColor"
                    : "none"
                }
              />
              {(kind === "authors" ? data.savedAuthors : data.savedArtists).includes(name)
                ? "Following"
                : "Follow"}
            </button>
          </div>
        ) : null}
        {profile?.description ? (
          <section className="panel" style={{ marginBottom: 25 }}>
            <h2>About {profile.name}</h2>
            {kind === "characters" && profile.image ? (
              <Image
                src={profile.image}
                width={140}
                height={140}
                unoptimized
                alt={profile.name}
                style={{ borderRadius: 8, marginBottom: 15 }}
              />
            ) : null}
            <p>{profile.description}</p>
            <a
              href={profile.source}
              className="gold"
              style={{ display: "inline-block", fontSize: 12, marginTop: 15 }}
              target="_blank"
              rel="noreferrer"
            >
              Verified source
            </a>
          </section>
        ) : null}
        <Explorer
          title={kind === "characters" ? `The world of ${name}` : `Stories by ${name}`}
          subtitle="Each credited video appears once, even when a performer voices several roles."
          initial={
            kind === "authors"
              ? { author: name }
              : kind === "characters"
              ? { character: name }
              : { artist: name }
          }
        />
      </>
    );
  }
  if (slug && !name)
    return (
      <EmptyState
        icon={BookOpen}
        title="A chapter still to be cataloged"
        description="This profile has not yet been verified in the current catalog. Explore the available stories while the archive grows."
        action={
          <Link href={`/${kind}`} className="button button-gold">
            Browse profiles
          </Link>
        }
      />
    );
  const Icon = kind === "authors" ? Users : kind === "artists" ? Mic2 : ScanFace;
  return (
    <>
      <PageHeading
        eyebrow={
          kind === "authors"
            ? "THE MINDS BEHIND THE MAGIC"
            : kind === "artists"
            ? "FAMILIAR VOICES. EXTRAORDINARY WORLDS."
            : "SOME CHARACTERS NEVER LEAVE US"
        }
        title={
          kind === "authors"
            ? "Writers of entire worlds"
            : kind === "artists"
            ? "Meet the voices"
            : "Old friends. New mysteries"
        }
        description={
          kind === "authors"
            ? "Each video counts once per credited author, including co-authored collections."
            : kind === "artists"
            ? "Voice credits include narration and chorus. Each video counts once per performer."
            : "Find a story featuring your favorite character."
        }
      />
      {names.length ? (
        <div className={kind === "characters" ? "directory-grid" : "directory-grid people-grid"}>
          {names.map((name) => {
            const count = counts.get(name) || 0;
            return (
              <Link
                className="directory-card"
                href={`/${kind.slice(0, -1)}/${byName.get(name)?.slug || slugify(name)}`}
                key={name}
              >
                {kind === "characters" ? (
                  <div className="directory-icon">
                    <Icon size={26} />
                  </div>
                ) : (
                  <PersonPortrait name={name} artist={kind === "artists"} image={byName.get(name)?.image} />
                )}
                <h2>{name}</h2>
                {authorBn[name] ? <p lang="bn">{authorBn[name]}</p> : null}
                <p style={{ marginTop: 9 }}>
                  {count ? `${count} ${count === 1 ? "story" : "stories"}` : "Explore the channel’s stories"}
                </p>
              </Link>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={Icon}
          title="The archive is growing"
          description="Verified credits will appear here after synchronization and editorial review."
        />
      )}
      <div style={{ marginTop: 35 }}>
        <Universe />
      </div>
    </>
  );
}
export function Universe() {
  const { stories } = useCatalog();
  const characters = [
    ...new Set(stories.map((s) => s.character).filter((s): s is string => Boolean(s))),
  ].slice(0, 3);
  return (
    <>
      <div className="section-heading">
        <div>
          <h2>A world of connections</h2>
          <p>Follow a writer, meet a character, discover a genre.</p>
        </div>
      </div>
      <div className="universe">
        <div className="universe-col">
          {["Taradas Bandyopadhyay", "Sharadindu Bandyopadhyay", "Bibhutibhushan Bandyopadhyay"].map((n) => (
            <Link href={`/author/${slugify(n)}`} className="universe-node" key={n}>
              {n}
            </Link>
          ))}
        </div>
        <Link href="/explore" className="universe-center">
          The story universe
        </Link>
        <div className="universe-col">
          {characters.map((n) => (
            <Link href={`/character/${slugify(n)}`} className="universe-node" key={n}>
              {n}
            </Link>
          ))}
          <Link href="/genres" className="universe-node">
            Literary genres
          </Link>
        </div>
      </div>
    </>
  );
}
export function OfficialPlaylists() {
  const { playlists } = useCatalog();
  return (
    <>
      <PageHeading
        eyebrow="A COLLECTION, CAREFULLY TOLD"
        title="From the official shelves"
        description="Playlists from Mir Afsar Ali’s YouTube channel, with the original episode order preserved."
      />
      {playlists.length ? (
        <div className="directory-grid">
          {playlists.map((p) => (
            <article className="playlist-card" key={p.id}>
              <Link href={`/playlist/${p.id}`}>
                <div className="playlist-cover">
                  {p.thumbnail ? (
                    <Image src={p.thumbnail} fill sizes="30vw" alt={p.title} unoptimized />
                  ) : (
                    <ListMusic />
                  )}
                </div>
                <div className="playlist-card-body">
                  <h2>{p.title}</h2>
                  <p>{p.count} videos · Official YouTube playlist</p>
                </div>
              </Link>
              <div className="playlist-card-actions">
                <PlaylistFavorite id={p.id} name={p.title} />
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={ListMusic}
          title="The official shelves are waiting"
          description="Official playlists appear after the first YouTube API synchronization. You can explore them directly on the creator’s channel now."
          action={
            <a
              className="button button-gold"
              href="https://www.youtube.com/@realmir/playlists"
              target="_blank"
              rel="noreferrer"
            >
              Visit official playlists
            </a>
          }
        />
      )}
    </>
  );
}
