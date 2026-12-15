"use client";
import { artwork } from "@/lib/images";
import { GenreMark } from "./genre-mark";
import Image from "next/image";
import Link from "@/components/ui/navigation-link";
import { useRef, type CSSProperties, type ReactNode } from "react";
import {
  AudioLines,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Headphones,
  Heart,
  Info,
  Play,
  Sun,
} from "lucide-react";
import { useCatalog } from "./providers";
import { useLibrary, usePlayer } from "@/lib/store";
import { StoryCard, StorySkeletons } from "./story-card";
import { authorBn, catalogGenres } from "@/lib/editorial";
import { duration, slugify } from "@/lib/utils";
import { PersonPortrait } from "./portrait";
import { rankedUploads } from "@/lib/discovery";
import type { Story } from "@/lib/types";
import { EmptyState } from "./shared";

import { editorialPicks, latestStories } from "@/lib/shelves";
import {useEffect,useState} from "react";
import {browse} from "./browse";

function FeaturedStory({ story, queue }: { story: Story; queue: string[] }) {
  const { site } = useCatalog();
  const play = usePlayer((s) => s.play);
  const saved = useLibrary((s) => s.data.favorites.includes(story.id));
  const toggle = useLibrary((s) => s.toggle);
  return (
    <section className="cinematic-hero" aria-label="Featured story">
      <Image
        src={artwork("/images/midnight-mansion.png")}
        fill
        preload
        overrideSrc={artwork("/images/midnight-mansion.png")}
        fetchPriority="high"
        sizes="(max-width: 760px) 100vw, 82vw"
        alt="Lantern-lit Bengali mansion in a midnight forest"
        className="hero-art"
      />
      <div className="hero-vignette" />
      <div className="hero-text">
        <div className="hero-kicker">
          <AudioLines size={21} />
          Featured story
        </div>
        <h1 lang={story.titleBn ? "bn" : "en"}>
          <Link href={`/story/${story.slug}`}>{story.titleBn || story.title}</Link>
        </h1>
        <div className="hero-meta">
          <span lang={authorBn[story.author] ? "bn" : "en"}>{authorBn[story.author] || story.author}</span>
          {story.genres[0] && <span>{story.genres[0].replaceAll("-", " ")}</span>}
          {story.episode && <span>Ep. {story.episode}</span>}
          {!!story.duration && (
            <span>
              <Clock3 size={14} />
              {duration(story.duration)}
            </span>
          )}
        </div>
        <p className="hero-tagline" lang="bn">
          {story.synopsis ||
            site?.tagline ||
            "কিছু ভয়, কিছু রহস্য, কিছু হাসি, কিছু প্রেম — গপ্পো মীরের ঠেক।"}
        </p>
        <div className="hero-actions">
          <button className="button button-gold" onClick={() => play(story.id, queue)}>
            <Play size={17} fill="currentColor" />
            Listen now
          </button>
          <button
            className="button button-glass"
            aria-pressed={saved}
            onClick={() => toggle("favorites", story.id)}
          >
            <Heart size={18} fill={saved ? "currentColor" : "none"} />
            {saved ? "Saved" : "Save"}
          </button>
          <Link
            className="hero-details"
            href={`/story/${story.slug}`}
            aria-label="Story details"
            title="Story details"
          >
            <Info size={21} />
          </Link>
        </div>
      </div>
    </section>
  );
}

export function Home() {
  const { stories, source, homepage, resources } = useCatalog(),
    data = useLibrary((s) => s.data);
  const latest = latestStories(stories);
  const hero = latest[0] ?? stories.find(s => s.format === "story");
  const [loadingPersonal, setLoadingPersonal] = useState(false);
  const [personal,setPersonal]=useState<Story[]>([]);
  const [matches,setMatches]=useState<{story:Story;reasons:string[]}[]>([]);
  const enabled=data.personalized!==false;
  const context=JSON.stringify({kind:"shelf",personalized:enabled,interests:enabled?data.interests:[],ids:data.consent?data.history.slice(0,60).map(h=>h.id):[],
    completed:enabled?data.completed:[],authors:enabled?data.savedAuthors:[],artists:enabled?data.savedArtists:[],series:enabled?data.followedSeries||[]:[],
    minutes:enabled?data.preferredMinutes||0:0,saved:enabled?[...new Set([...data.favorites,...data.playlists.flatMap(p=>p.storyIds)])].slice(0,500):[]});
  useEffect(()=>{
    const body=JSON.parse(context);
    setMatches([]);setPersonal([]);
    const loading = Boolean(body.minutes || [body.ids,body.interests,body.authors,body.artists,body.series,body.saved].some(v=>v.length));
    setLoadingPersonal(loading);
    if (!loading) return;
    const controller=new AbortController();
    browse<{history:Story[];picks:typeof matches}>(body,controller.signal).then(r=>{
      if(!controller.signal.aborted){setPersonal(r.history);setMatches(r.picks)}
    }).catch(()=>{}).finally(() => {
      if (!controller.signal.aborted) setLoadingPersonal(false);
    });
    return ()=>controller.abort();
  },[context]);
  const continueStories = (data.consent?data.history:[])
    .filter((h) => !h.completed && h.position > 0)
    .map((h) => personal.find((s) => s.id === h.id))
    .filter((s): s is Story => Boolean(s));
  const picks = editorialPicks
    .map((id) => stories.find((s) => s.id === id))
    .filter((s): s is Story => Boolean(s));
  const recommendations=enabled?matches.map(m=>m.story):[];
  const mostViewed = rankedUploads(stories, "views").slice(0, 8);
  const mostLiked = rankedUploads(stories, "likes").slice(0, 4);
  const originals = stories.filter((s) => /GMT\s*Originals/i.test(s.officialTitle)).slice(0, 4);
  const specials = stories.filter((s) => /\bspecial\b/i.test(s.officialTitle)).slice(0, 4);
  const genres = catalogGenres(resources);
  if (!stories.length)
    return (
      <>
        <EmptyState
          icon={BookOpen}
          title="The next chapter is on its way"
          description="There are no current public records in this catalog. The archive will return after its next successful synchronization."
          action={
            <a
              className="button button-gold"
              href="https://www.youtube.com/@realmir"
              target="_blank"
              rel="noreferrer"
            >
              Visit the official channel
            </a>
          }
        />
      </>
    );
  return (
    <>
      {hero && <FeaturedStory
        story={hero}
        queue={[hero.id, ...latest.filter((s) => s.id !== hero.id).map((s) => s.id)]}
      />}
      <StoryShelf title="Latest stories" href="/latest" stories={latest} />
      <StoryShelf
        title={mostViewed.length ? "Most popular" : "Story picks"}
        subtitle={mostViewed.length && source === "reference-catalog" ? "Among recent uploads on YouTube" : undefined}
        href={mostViewed.length ? "/trending" : "/stories"}
        stories={mostViewed.length ? mostViewed : picks}
      />
      <section className="authors-section">
        <SectionHeading title="Featured authors" href="/authors" />
        <div className="author-home-grid">
          {[
            "Bibhutibhushan Bandyopadhyay",
            "Sarat Chandra Chattopadhyay",
            "Arthur Conan Doyle",
            "Sharadindu Bandyopadhyay",
          ].map((author) => (
            <Link href={`/author/${slugify(author)}`} className="author-home" key={author}>
              <PersonPortrait name={author} />
              <div>
                <h3>{author}</h3>
                <span>
                  Explore their stories <ChevronRight size={12} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
      {resources?.announcements?.slice(0, 2).map((a) => (
        <div className="info-note" id={a.slug} key={a.slug}>
          <Info size={16} />
          <div>
            <strong>{a.name}</strong>
            {a.description ? <p>{a.description}</p> : null}
            <a href={a.source} className="gold" target="_blank" rel="noreferrer">
              Official announcement source
            </a>
          </div>
        </div>
      ))}
      {homepage?.announcement && (
        <div className="info-note">
          <Info size={16} />
          <span>{homepage.announcement}</span>
        </div>
      )}
      {loadingPersonal && data.consent && data.history.some(h => !h.completed && h.position > 0) && (
        <section className="story-shelf">
          <SectionHeading title="Continue listening" />
          <StorySkeletons layout="shelf" count={Math.min(5, data.history.length)} />
        </section>
      )}
      {!!continueStories.length && (
        <StoryShelf title="Continue listening" href="/library/history" stories={continueStories} />
      )}
      <section className="genre-section">
        <SectionHeading title="Browse genres" href="/genres" />
        <div className="genre-grid">
          {genres.slice(0, 6).map((g) => {
            return (
              <Link
                href={`/genre/${g.slug}`}
                key={g.slug}
                className={`genre-tile genre-${g.slug}`}
                style={{ "--genre-color": g.color } as CSSProperties}
              >
                <GenreMark slug={g.slug} />
                <div>
                  <span lang="bn">{g.bn}</span>
                  <h3>{g.name}</h3>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
      <section className="editorial-banner">
        <Link href="/about" className="editorial-cover">
          <Image
            src={artwork("/images/gmt-official-cover.jpeg")}
            overrideSrc={artwork("/images/gmt-official-cover.jpeg")}
            width={110}
            height={110}
            alt="Goppo Mir-er Thek original cover artwork"
          />
        </Link>
        <div>
          <span className="eyebrow">গপ্পো মীরের ঠেক</span>
          <h2 lang="bn">চোখ বন্ধ করুন। গল্প শুরু হোক।</h2>
          <p lang="bn" className="header-quote">
            কিছু ভয়, কিছু রহস্য, কিছু হাসি, কিছু প্রেম — গপ্পো মীরের ঠেক।
          </p>
        </div>
        <Link href="/about" className="button button-outline">
          Meet the storyteller <Headphones size={16} />
        </Link>
      </section>
      {loadingPersonal && enabled ? (
        <section className="story-shelf">
          <SectionHeading title="Made for you" />
          <StorySkeletons layout="shelf" count={5} />
        </section>
      ) : recommendations.length ? (
        <StoryShelf title="Made for you" subtitle={matches[0]?.reasons.slice(0,2).join(" · ")} href="/explore" stories={recommendations} />
      ) : null}
      {mostLiked.length ? (
        <StoryShelf title="Most liked" href="/explore?sort=likes" stories={mostLiked} />
      ) : null}
      {originals.length ? (
        <StoryShelf title="GMT Originals" href="/search?q=GMT%20Originals" stories={originals} />
      ) : null}
      {specials.length ? (
        <StoryShelf title="A few special chapters" href="/search?q=special" stories={specials} />
      ) : null}
      <section className="quick-escapes">
        <div>
          <span className="eyebrow">HOW MUCH TIME DO YOU HAVE?</span>
          <h2>There’s always time for a story.</h2>
        </div>
        <Link href="/explore?duration=short">
          <Clock3 size={20} />
          <span>
            A little break<small>Under 30 minutes</small>
          </span>
          <ChevronRight size={18} />
        </Link>
        <Link href="/explore?duration=long">
          <Sun size={20} />
          <span>
            A slow evening<small>1–2 hours</small>
          </span>
          <ChevronRight size={18} />
        </Link>
        <Link href="/explore?duration=epic">
          <BookOpen size={20} />
          <span>
            A world to live in<small>2 hours and beyond</small>
          </span>
          <ChevronRight size={18} />
        </Link>
      </section>
      {source === "reference-catalog" ? (
        <p className="catalog-attribution">
          YouTube rankings cover recent uploads until the full archive syncs.{" "}
          <Link href="/about">About this library</Link>
        </p>
      ) : null}
    </>
  );
}

type HeadingProps = { title: string; subtitle?: string; href?: string; children?: ReactNode };
function SectionHeading({ title, subtitle, href, children }: HeadingProps) {
  return (
    <div className="section-heading">
      <div>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="shelf-actions">
        {href && (
          <Link href={href} className="view-all">
            View all
          </Link>
        )}
        {children}
      </div>
    </div>
  );
}

export function StoryShelf({ title, subtitle, href, stories }: HeadingProps & { stories: Story[] }) {
  const ref = useRef<HTMLDivElement>(null);
  if (!stories.length) return null;
  const queue = stories.map((s) => s.id);
  const scroll = (direction: number) => {
    const shelf = ref.current;
    if (!shelf) return;
    const end = shelf.scrollWidth - shelf.clientWidth;
    const left =
      direction === 1 && shelf.scrollLeft >= end - 1
        ? 0
        : direction === -1 && shelf.scrollLeft <= 1
        ? end
        : shelf.scrollLeft + direction * shelf.clientWidth;
    shelf.scrollTo({
      left,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  };
  return (
    <section className="story-shelf">
      <SectionHeading title={title} subtitle={subtitle} href={href}>
        <div className="shelf-scroll-controls">
          <button className="icon-button" aria-label={`Previous ${title}`} onClick={() => scroll(-1)}>
            <ChevronLeft size={17} />
          </button>
          <button className="icon-button" aria-label={`More ${title}`} onClick={() => scroll(1)}>
            <ChevronRight size={17} />
          </button>
        </div>
      </SectionHeading>
      <div className="story-shelf-grid" ref={ref}>
        {stories.map((story) => (
          <StoryCard key={story.id} story={story} queue={queue} />
        ))}
      </div>
    </section>
  );
}
