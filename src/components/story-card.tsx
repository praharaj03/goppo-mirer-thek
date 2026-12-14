"use client";
import { requireLibrary } from "@/lib/store";
import { shareStory } from "./share";
import Image from "next/image";
import Link from "@/components/ui/navigation-link";
import { Heart, Play, Plus, Check, Eye, ThumbsUp, Share2 } from "lucide-react";
import type { Story } from "@/lib/types";
import { useLibrary, useNotice, usePlayer } from "@/lib/store";
import { duration, number } from "@/lib/utils";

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
  const portrait = Boolean(story.isShort);
  const saved = useLibrary((s) => s.data.favorites.includes(story.id));
  const later = useLibrary((s) => s.data.watchLater.includes(story.id));
  const toggle = useLibrary((s) => s.toggle);
  const play = usePlayer((s) => s.play);
  const history = useLibrary((s) => s.data.history.find((p) => p.id === story.id));
  const resume = history && !history.completed && history.duration > 0 && history.position > 0;
  const href = `/story/${story.slug}`;
  const metrics = story.views != null || story.likes != null;
  return (
    <article
      data-upload={story.isShort ? "shorts" : "videos"}
      className={`story-card ${portrait ? "portrait-card" : ""} ${list ? "story-card-list" : ""}`}
    >
      <div className="story-cover">
        <Link href={href} tabIndex={portrait ? -1 : undefined} aria-label={`Details for ${story.title}`}>
          <Image
            src={story.thumbnail}
            alt={`Official YouTube artwork for ${story.title}`}
            fill
            className="story-image"
            unoptimized
          />
        </Link>
        {story.broadcast && (
          <span className="broadcast-badge">
            {story.broadcast === "live"
              ? "LIVE"
              : story.scheduledAt
              ? new Date(story.scheduledAt).toLocaleString("en-IN", {
                  timeZone: "Asia/Kolkata",
                  dateStyle: "medium",
                  timeStyle: "short",
                }) + " IST"
              : "Upcoming"}
          </span>
        )}
        <button className="card-share" aria-label={"Share " + story.title} onClick={() => shareStory(story)}>
          <Share2 size={16} />
        </button>
        {story.duration > 0 && <span className="duration-badge">{duration(story.duration, true)}</span>}
        <button
          className={portrait ? "short-play" : "cover-play"}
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
            useNotice.getState().show(saved ? "Removed from favorites." : "Added to your favorites.");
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
            useNotice.getState().show(later ? "Removed from Watch later." : "Added to Watch later.");
          }}
          aria-label={later ? `Remove ${story.title} from watch later` : `Watch ${story.title} later`}
        >
          {later ? <Check size={17} /> : <Plus size={18} />}
        </button>
        {!portrait && (
          <p>
            {story.author === "Credits in original description"
              ? story.character || "Goppo Mir-er Thek"
              : story.author}
          </p>
        )}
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
