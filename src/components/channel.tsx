"use client";

import Image from "next/image";
import { ExternalLink, Share2, MessageSquareText, Radio } from "lucide-react";
import { CHANNEL_URL } from "@/lib/editorial";
import { useCatalog } from "./providers";
import { UploadTabs } from "./upload-tabs";
import { StoryCard } from "./story-card";
import { EmptyState } from "./shared";
import { shareLink } from "./share";

export function ChannelPage({ tab }: { tab: "posts" | "live" }) {
  const { resources, stories } = useCatalog();
  const posts = resources?.posts || [];
  const live = stories.filter((s) => s.broadcast === "live");
  const upcoming = stories
    .filter((s) => s.broadcast === "upcoming")
    .sort((a, b) => (a.scheduledAt || "").localeCompare(b.scheduledAt || ""));
  const broadcasts = [...live, ...upcoming];
  const isPosts = tab === "posts";
  return (
    <>
      <UploadTabs active={tab} />
      <div className="channel-heading">
        <h1>{isPosts ? "Community posts" : "Live and upcoming"}</h1>
        <a
          className="button button-outline button-sm"
          href={CHANNEL_URL + (isPosts ? "/posts" : "/streams")}
          target="_blank"
          rel="noreferrer"
        >
          {isPosts ? "All posts on YouTube" : "Streams on YouTube"} <ExternalLink size={15} />
        </a>
      </div>
      {isPosts ? (
        posts.length ? (
          <div className="channel-posts">
            {posts.map((post) => (
              <article className="panel" id={post.slug} key={post.slug}>
                <h2>{post.name}</h2>
                <p>{post.description}</p>
                {post.image && <Image unoptimized src={post.image} width={700} height={400} alt="" />}
                <div className="detail-actions">
                  <a href={post.source} className="gold" target="_blank" rel="noreferrer">
                    Original post <ExternalLink size={14} />
                  </a>
                  <button
                    className="icon-button"
                    aria-label={"Share " + post.name}
                    onClick={() => shareLink(post.name, post.source)}
                  >
                    <Share2 size={17} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={MessageSquareText}
            title="Follow the conversation"
            description="Find Mir’s latest photos, polls and announcements on the official YouTube Posts page."
            action={
              <a
                className="button button-gold"
                href={CHANNEL_URL + "/posts"}
                target="_blank"
                rel="noreferrer"
              >
                Open Community posts <ExternalLink size={16} />
              </a>
            }
          />
        )
      ) : broadcasts.length ? (
        <div className="story-grid">
          {broadcasts.map((s) => (
            <StoryCard key={s.id} story={s} queue={[s.id]} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Radio}
          title="No live releases right now"
          description="Scheduled premieres and live broadcasts will appear here when available."
        />
      )}
    </>
  );
}
