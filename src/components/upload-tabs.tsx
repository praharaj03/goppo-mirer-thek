"use client";

import { useState } from "react";
import { Clapperboard, TvMinimalPlay, MessageSquareText, Radio } from "lucide-react";
import Link from "./ui/navigation-link";
import { useCatalog } from "./providers";
import { StoryCard } from "./story-card";
import { EmptyState } from "./shared";
import { filterStories, uploadsOfType, type UploadType } from "@/lib/discovery";

const tabs = [
  { type: "videos", href: "/", label: "Videos", Icon: TvMinimalPlay },
  { type: "shorts", href: "/shorts", label: "Shorts", Icon: Clapperboard },
] as const;

export function UploadTabs({
  active,
  onChange,
}: {
  active: UploadType | "posts" | "live";
  onChange?: (type: UploadType) => void;
}) {
  return (
    <nav className="upload-tabs" aria-label="Upload type">
      {tabs.map(({ type, href, label, Icon }) => {
        const content = (
          <>
            <Icon aria-hidden size={18} />
            {label}
          </>
        );
        return onChange ? (
          <button key={type} type="button" aria-pressed={active === type} onClick={() => onChange(type)}>
            {content}
          </button>
        ) : (
          <Link key={type} href={href} aria-current={active === type ? "page" : undefined}>
            {content}
          </Link>
        );
      })}
      {!onChange && (
        <>
          <Link href="/live" aria-current={active === "live" ? "page" : undefined}>
            <Radio size={18} aria-hidden />
            Live
          </Link>
          <Link href="/posts" aria-current={active === "posts" ? "page" : undefined}>
            <MessageSquareText size={18} aria-hidden />
            Posts
          </Link>
        </>
      )}
    </nav>
  );
}

const sorts = [
  ["latest", "Latest"],
  ["views", "Popular"],
  ["oldest", "Oldest"],
] as const;

export function ShortsPage() {
  const { stories, source } = useCatalog();
  const [sort, setSort] = useState<string>("latest");
  const [limit, setLimit] = useState(24);
  const shorts = uploadsOfType(stories, "shorts");
  const results = filterStories(shorts, { sort }).filter((s) => sort !== "views" || s.views != null);
  const queue = results.map((s) => s.id);
  return (
    <>
      <UploadTabs active="shorts" />
      <h1 className="sr-only">YouTube Shorts</h1>
      <div className="shorts-toolbar">
        <div role="group" aria-label="Sort Shorts">
          {sorts.map(([value, label]) => (
            <button
              key={value}
              aria-pressed={value === sort}
              onClick={() => {
                setLimit(24);
                setSort(value);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {source === "reference-catalog" && <span>Recent YouTube uploads</span>}
      </div>
      {results.length ? (
        <div className="story-grid shorts-grid">
          {results.slice(0, limit).map((story) => (
            <StoryCard key={story.id} story={story} queue={queue} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Clapperboard}
          title={shorts.length ? "View counts unavailable" : "No Shorts available"}
          description={
            shorts.length
              ? "Choose Latest to see Shorts without view counts."
              : "Check back after the channel updates."
          }
        />
      )}
      {results.length > limit && (
        <button className="button button-outline more-shorts" onClick={() => setLimit(limit + 24)}>
          Show more Shorts
        </button>
      )}
    </>
  );
}
