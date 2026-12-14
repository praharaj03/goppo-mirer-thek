"use client";
import { requireLibrary } from "@/lib/store";
import { shareStory } from "./share";
import Image from "next/image";
import { useState } from "react";
import Link from "@/components/ui/navigation-link";
import { Heart, Play, Plus, Check, Eye, ThumbsUp, Share2 } from "lucide-react";
import type { Story } from "@/lib/types";
import { toast } from "sonner";
import { useLibrary, usePlayer } from "@/lib/store";
import { duration, number } from "@/lib/utils";

export function StorySkeletons({ layout, count = 8 }: { layout: "grid" | "list" | "shelf"; count?: number }) {
  const list = layout === "list";
  return (
    <div
      className={list ? "story-list" : layout === "shelf" ? "story-shelf-grid" : "story-grid"}
      role="status"
      aria-label="Loading stories"
    >
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={list ? "story-card story-card-list" : "story-card"} aria-hidden="true">
          <div className="story-cover skeleton" />
          <div className="story-card-info">
            <div className="skeleton title-placeholder" />
            <div className="skeleton author-placeholder" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function StoryCard({
  story,
  queue,
  list = false,
  showBothTitles = false,
}: {
  story: Story;
  queue?: string[];
  list?: boolean;
  showBothTitles?: boolean;
}) {
  const saved = useLibrary((s) => s.data.favorites.includes(story.id));
  const later = useLibrary((s) => s.data.watchLater.includes(story.id));
  const toggle = useLibrary((s) => s.toggle);
  const play = usePlayer((s) => s.play);
  const history = useLibrary((s) => s.data.history.find((p) => p.id === story.id));
  const resume = history && !history.completed && history.duration > 0 && history.position > 0;
  const href = `/story/${story.slug}`;
  const metrics = story.views != null || story.likes != null;
  const [artwork, setArtwork] = useState<{ src: string; failed: boolean }>();
  const pending = artwork?.src !== story.thumbnail;
  return (
    <article className={list ? "story-card story-card-list" : "story-card"}>
      <div className="story-cover">
        <Link href={href} className={pending ? "skeleton" : undefined} aria-label={`Details for ${story.title}`}>
          <Image
            key={story.thumbnail}
            src={story.thumbnail}
            alt={`Official YouTube artwork for ${story.title}`}
            fill
            className="story-image" sizes={list?"140px":"(max-width: 760px) 48vw, 240px"}
            unoptimized
            onLoad={() => setArtwork({ src: story.thumbnail, failed: false })}
            onError={() => setArtwork({ src: story.thumbnail, failed: true })}
            style={{ opacity: pending || artwork?.failed ? 0 : 1 }}
          />
          {!pending && artwork?.failed && <span className="cover-fallback">{story.titleBn || story.title}</span>}
        </Link>
        <button className="card-share" aria-label={"Share " + story.title} onClick={() => shareStory(story)}>
          <Share2 size={16} />
        </button>
        {story.duration > 0 && <span className="duration-badge">{duration(story.duration, true)}</span>}
        <button
          className="cover-play"
          onClick={() => play(story.id, queue)}
          aria-label={`Play ${story.title}`}
        >
          <Play size={20} fill="currentColor" />
        </button>
        <button
          className={`card-favorite ${saved ? "saved" : ""}`}
          onClick={() => {
            if (!requireLibrary()) return;
            toggle("favorites", story.id);
            toast.success(saved ? "Removed from favorites." : "Added to your favorites.");
          }}
          aria-label={saved ? `Remove ${story.title} from favorites` : `Save ${story.title} to favorites`}
        >
          <Heart size={17} fill={saved ? "currentColor" : "none"} />
        </button>
        {resume && (
          <div className="story-progress">
            <span style={{ width: `${Math.min(100, (history.position / history.duration) * 100)}%` }} />
          </div>
        )}
      </div>
      <div className="story-card-info">
        <Link
          href={href}
          className="story-card-title"
          lang={story.titleBn || /[\u0980-\u09FF]/.test(story.title) ? "bn" : "en"}
          title={story.title}
        >
          {story.titleBn || story.title}
        </Link>
        {showBothTitles && story.titleBn && <p className="roman-title">{story.title}</p>}
        <button
          className={`icon-button later-button ${later ? "gold" : ""}`}
          onClick={() => {
            if (!requireLibrary()) return;
            toggle("watchLater", story.id);
            toast.success(later ? "Removed from Watch later." : "Added to Watch later.");
          }}
          aria-label={later ? `Remove ${story.title} from watch later` : `Watch ${story.title} later`}
        >
          {later ? <Check size={17} /> : <Plus size={18} />}
        </button>
        <p>
          {story.author === "Credits in original description"
            ? story.character || "Goppo Mir-er Thek"
            : story.author}
        </p>
        {(resume || metrics) && (
          <div className="story-card-bottom">
            {resume ? (
              <span>{Math.ceil(Math.max(0, history.duration - history.position) / 60)} min left</span>
            ) : (
              <>
                {story.views != null && (
                  <span>
                    <Eye size={13} />
                    {number(story.views)} views
                  </span>
                )}
                {story.likes != null && (
                  <span>
                    <ThumbsUp size={13} />
                    {number(story.likes)} likes
                  </span>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
