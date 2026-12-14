"use client";
import { shareStory, watchOnYouTube } from "./share";
import { useEffect, useRef, useState } from "react";
import { RainControl } from "./rain-control";
import Image from "next/image";
import Link from "@/components/ui/navigation-link";
import {
  BookmarkPlus,
  Share2,
  Youtube,
  Ellipsis,
  Heart,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  ListMusic,
  Maximize2,
  X,
  GripVertical,
} from "lucide-react";
import { toast } from "sonner";
import { requireLibrary, useLibrary, useMember, usePlayer } from "@/lib/store";
import { duration, youtubeUrl } from "@/lib/utils";
import { useCatalog } from "./providers";
import { loadAPI, type MediaPlayer, youtubePlayer } from "./player/youtube";
import { nativePlayer } from "./player/native";
import { useQueueStories, navigate } from "./player/queue";
import { Transport, VolumeControl } from "./player/controls";
import { usePreferences, savePosition } from "./player/preferences";
export function Player() {
  const requestId = usePlayer((s) => s.requestId);
  const { stories:previews } = useCatalog(),
    current = usePlayer((s) => s.current),
    dismissed = usePlayer((s) => s.dismissed),
    activeQueue = usePlayer((s) => s.queue),
    play = usePlayer((s) => s.play),
    close = usePlayer((s) => s.close),
    setQueue = usePlayer((s) => s.setQueue);
  const stories=useQueueStories(previews,current,activeQueue,requestId,close);
  const [playing, setPlaying] = useState(false),
    [position, setPosition] = useState(0),
    [total, setTotal] = useState(0),
    [expanded, setExpanded] = useState(false),
    [error, setError] = useState(""),
    [queueOpen, setQueueOpen] = useState(false),
    [speed, setSpeed] = useState(1),
    [volume, setVolume] = useState(80);
  const container = useRef<HTMLDivElement>(null),
    player = useRef<MediaPlayer | null>(null),
    drag = useRef<number | null>(null);
  const [volumeOpen, setVolumeOpen] = useState(false);
  const [hardwareVolume, setHardwareVolume] = useState(false);
  const podcastAudio = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    if (matchMedia("(pointer: coarse)").matches && navigator.maxTouchPoints > 0) {
      setHardwareVolume(true);
      setVolume(100);
    }
  }, []);
  const [ready, setReady] = useState(false);
  const [previewQueue, setPreviewQueue] = useState(() => {
    const first =
      stories.find((s) => s.media?.audio) ||
      stories.find((s) => s.id === "BGrdMnh2pEs") ||
      stories[0];
    return first
      ? [
          first.id,
          ...stories
            .filter((s) => s.id !== first.id && s.format === "story")
            .slice(0, 8)
            .map((s) => s.id),
        ]
      : [];
  });
  const queue = current ? activeQueue : previewQueue;
  const selected = stories.find((s) => s.id === (current || queue[0]));
  // Keep the dock and its audio controls mounted while queue details arrive.
  const story = selected ?? (current ? previews[0] : undefined);
  const media = selected?.media;
  const [failedAudio, setFailedAudio] = useState<number | null>(null);
  const podcast = media?.audio?.startsWith("https://sphinx.acast.com/");
  const useVideo = podcast && (expanded || failedAudio === requestId);
  const direct = useVideo ? undefined : media?.video || media?.audio;
  const handoff = useRef<{ position: number; playing: boolean; request: number } | null>(null);
  // Retain the podcast element (and its buffered media) during video playback.
  useEffect(() => {
    const audio = podcastAudio.current;
    return () => {
      if (audio) {
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
      }
    };
  }, [current, requestId, podcast]);
  const changeSize = (next: boolean) => {
    const audio = podcastAudio.current;
    if (podcast && next) void loadAPI().catch(() => {});
    if (podcast && !next && audio && failedAudio !== requestId) {
      const p = player.current;
      // A cued YouTube video reports the rounded start second before first play.
      // Keep the exact podcast offset until the video actually plays or seeks.
      const state = ready ? p?.getPlayerState() : undefined;
      const useAudioTime = !ready || state === -1 || state === 5 || !audio.paused;
      const time = useAudioTime ? audio.currentTime : p?.getCurrentTime() ?? audio.currentTime;
      const playNow = !audio.paused || (ready && playing);
      handoff.current = { position: time, playing: playNow, request: requestId };
      if (ready) p?.pauseVideo();
      if (Math.abs(audio.currentTime - time) > 0.1) audio.currentTime = time;
      if (playNow) void audio.play().catch(() => {});
    } else if (podcast && ready && player.current && failedAudio !== requestId && expanded !== next) {
      handoff.current = {
        position: player.current.getCurrentTime(),
        playing: audio ? !audio.paused : playing,
        request: requestId,
      };
    }
    setExpanded(next);
    setQueueOpen(false);
  };
  const saved = useLibrary((s) => !!story && s.data.favorites.includes(story.id));
  const toggle = useLibrary((s) => s.toggle);
  const preferences=usePreferences(speed,volume);
  useEffect(() => {
    setReady(false);
    setQueueOpen(false);
    if (!current || !selected || !container.current) return;
    const resume = handoff.current?.request === requestId ? handoff.current : null;
    handoff.current = null;
    if (!direct && !expanded && !resume) window.scrollTo({ top: 0, behavior: "instant" });
    let disposed = false;
    let interval: ReturnType<typeof setInterval> | undefined;
    let ticks = 0;
    setError("");
    setPosition(resume?.position || 0);
    if (!resume) setTotal(0);
    setPlaying(resume?.playing || false);
    const audio = podcastAudio.current;
    let waitingForVideo = Boolean(!direct && audio && !audio.paused && resume?.playing);
    const finishSwitch = () => {
      if (waitingForVideo) {
        waitingForVideo = false;
        audio?.pause();
      }
    };
    const node = document.createElement("div");
    container.current.replaceChildren(node);
    const initialize = async () => {
      if (!direct) await loadAPI();
      if (disposed) return;
      const events = {
        onReady: () => {
          if (disposed) return;
          const progress = useLibrary.getState().data.history.find((p) => p.id === current);
          const startAt =
            waitingForVideo && audio ? audio.currentTime : resume?.position ?? usePlayer.getState().startAt;
          if (
            startAt !== null &&
            (direct || !resume || (resume.playing && Math.abs(startAt - Math.floor(resume.position)) > 0.75))
          )
            player.current?.seekTo(startAt, true);
          else if (
            startAt === null &&
            progress &&
            !progress.completed &&
            useMember.getState().signedIn &&
            useLibrary.getState().data.consent
          )
            player.current?.seekTo(progress.position, true);
          player.current?.setVolume(preferences.current.volume);
          player.current?.setPlaybackRate(preferences.current.speed);
          setReady(true);
        },
        onStateChange: (event: { data: number }) => {
          if (disposed) return;
          if (event.data === 1 || event.data === 2 || event.data === 0) finishSwitch();
          setPlaying(event.data === 1 || waitingForVideo);
          if (event.data === 0) {
            const p = player.current;
            useLibrary.getState().progress({
              id: current,
              position: p?.getDuration() || 0,
              duration: p?.getDuration() || 0,
              updatedAt: new Date().toISOString(),
              completed: true,
            });
            navigate(1);
          }
        },
        onError: () => {
          if (disposed) return;
          finishSwitch();
          if (podcast && direct) {
            handoff.current = {
              position: player.current?.getCurrentTime() || resume?.position || 0,
              playing: true,
              request: requestId,
            };
            setFailedAudio(requestId);
          } else setError(direct ? "This media file couldn’t load." : "This video cannot be played here.");
        },
      };
      if (direct) {
        const element = audio || document.createElement(media?.video ? "video" : "audio");
        element.setAttribute("playsinline", "");
        element.onloadedmetadata = () => {
          if (disposed) return;
          events.onReady();
          if (resume?.playing !== false) void element.play().catch(() => setPlaying(false));
          else element.pause();
        };
        element.onvolumechange = () => {
          if (!disposed) setVolume(element.muted ? 0 : Math.round(element.volume * 100));
        };
        element.onplay = () => events.onStateChange({ data: 1 });
        element.onpause = () => events.onStateChange({ data: 2 });
        element.onended = () => events.onStateChange({ data: 0 });
        element.onerror = events.onError;
        player.current = nativePlayer(element,!!audio,events.onError);
        if (!audio) node.replaceWith(element);
        if (element.getAttribute("src") !== direct) element.src = direct;
        else if (element.readyState >= 1) element.onloadedmetadata(new Event("loadedmetadata"));
      } else if (window.YT) {
        player.current = youtubePlayer(node,current,resume,events);
      }
      interval = setInterval(() => {
        const p = player.current;
        if (!p || typeof p.getCurrentTime !== "function") return;
        const pos = p.getCurrentTime(),
          dur = p.getDuration();
        if (waitingForVideo && audio) {
          setPosition(audio.currentTime);
          return;
        }
        if (p.getVolume && p.getPlayerState() === 1) {
          const observed = p.isMuted?.() ? 0 : p.getVolume();
          if (Number.isFinite(observed) && observed !== preferences.current.volume) setVolume(observed);
        }
        setPosition(pos);
        setTotal(dur);
        if (p.getPlayerState() === 1 && ++ticks % 15 === 0 && dur > 0)
          savePosition(current,pos,dur);
      }, 1000);
    };
    initialize().catch((e) => {
      if (!disposed) {
        finishSwitch();
        setError(e.message);
      }
    });
    return () => {
      disposed = true;
      if (interval) clearInterval(interval);
      const p = player.current;
      if (p && typeof p.getCurrentTime === "function") {
        const pos = p.getCurrentTime(),
          dur = p.getDuration();
        if (dur > 0 && pos > 0)
          savePosition(current,pos,dur);
      }
      p?.destroy();
      player.current = null;
    };
  }, [current, requestId, direct, media?.video, podcast, selected?.id]);
  useEffect(() => {
    if (dismissed) {
      setExpanded(false);
      setVolumeOpen(false);
      setQueueOpen(false);
    }
  }, [dismissed]);
  if (!story) return null;
  const index = queue.indexOf(story.id);
  const updateQueue = current ? setQueue : setPreviewQueue;
  const elapsed = current ? position : 0;
  const length = (current && total) || story.duration;
  const seek = (value: number) => {
    const offset = Math.max(0, Math.min(value, length));
    if (!current) play(story.id, queue, offset);
    else if (ready) {
      player.current?.seekTo(offset, true);
      setPosition(offset);
    }
  };
  const startOrPause = () => {
    if (!current || error) play(story.id, queue);
    else if (ready) {
      if (playing) player.current?.pauseVideo();
      else player.current?.playVideo();
    }
  };
  return (
    <section
      className={`playback ${expanded ? "expanded" : ""}`}
      inert={dismissed}
      aria-label={direct ? "GMT story player" : "YouTube story player"}
    >
      {current && podcast && <audio key={requestId} ref={podcastAudio} preload="auto" hidden />}
      {current && selected && (
        <div className="inline-video" hidden={!!direct && !expanded && !error}>
          <div className="video-toolbar">
            <span>{story.titleBn || story.title}</span>
            {!direct && (
              <button
                className="quality-help"
                onClick={() =>
                  toast.info(
                    "In the video, open Settings ⚙ and choose Quality. Available resolutions depend on the video and device.",
                  )
                }
                aria-label="Video quality options"
              >
                Quality
              </button>
            )}
            <button
              className="icon-button"
              onClick={() => {
                changeSize(!expanded);
              }}
              aria-label={expanded ? "Shrink player" : "Expand player"}
            >
              {expanded ? <ChevronDown size={19} /> : <ChevronUp size={19} />}
            </button>
            <button
              className="icon-button"
              disabled={!ready}
              onClick={() => player.current?.getIframe().requestFullscreen()}
              aria-label="Fullscreen video"
            >
              <Maximize2 size={16} />
            </button>
          </div>
          <div className="player-video" ref={container} />
          {error && (
            <p role="alert" className="player-error">
              {error}{" "}
              <a href={youtubeUrl(story.id)} target="_blank" rel="noreferrer">
                Open on YouTube <ExternalLink size={13} />
              </a>
            </p>
          )}
        </div>
      )}
      <div className="player-dock" aria-busy={!selected}>
        <div className="track">
          {current && (!direct || media?.video || podcast) ? (
            <button
              className="track-preview"
              aria-label={expanded ? "Minimize video" : "Maximize video"}
              onClick={() => {
                changeSize(!expanded);
              }}
            >
              <Image src={story.thumbnail} alt="" width={92} height={52} unoptimized />
              <Maximize2 size={16} />
            </button>
          ) : (
            <Image src={story.thumbnail} alt="" width={92} height={52} unoptimized />
          )}
          <Link href={`/story/${story.slug}`}>
            <strong>{story.title}</strong>
            <span>
              {story.author === "Credits in original description" ? "Goppo Mir-er Thek" : story.author}
            </span>
          </Link>
          <button
            className={`icon-button ${saved ? "gold" : ""}`}
            aria-label={saved ? "Unlike current story" : "Like current story"}
            title="Save to GMT Favorites"
            aria-pressed={saved}
            onClick={() => toggle("favorites", story.id)}
          >
            <Heart size={18} fill={saved ? "currentColor" : "none"} />
          </button>
          <button
            className="icon-button"
            aria-label="Share current story"
            title="Share"
            onClick={() => shareStory(story)}
          >
            <Share2 size={18} />
          </button>
          <a
            className="icon-button listen-youtube"
            aria-label="Listen on YouTube"
            title="Listen on YouTube"
            href={watchOnYouTube(story, elapsed)}
            target="_blank"
            rel="noreferrer"
            onClick={() => {
              if (ready && playing) player.current?.pauseVideo();
            }}
          >
            <Youtube size={21} />
          </a>
        </div>
        <Transport {...{play,queue,index,elapsed,length,seek,current,ready,error,playing,startOrPause}}/>
        <div className="player-tools">
          <select
            value={speed}
            onChange={(e) => {
              const value = Number(e.target.value);
              setSpeed(value);
              if (ready) player.current?.setPlaybackRate(value);
            }}
            aria-label="Playback speed"
          >
            {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((s) => (
              <option key={s} value={s}>
                {s}×
              </option>
            ))}
          </select>
          {current && (
            <button
              className="icon-button"
              onClick={() => {
                if (!requireLibrary()) return;
                const state = useLibrary.getState();
                state.patch({
                  bookmarks: [
                    ...state.data.bookmarks,
                    {
                      id: crypto.randomUUID(),
                      storyId: story.id,
                      position,
                      label: `At ${duration(position, true)}`,
                    },
                  ],
                });
                toast.success("Moment bookmarked in your library.");
              }}
              aria-label="Bookmark current moment"
            >
              <BookmarkPlus size={18} />
            </button>
          )}
          <button
            className={`icon-button ${queueOpen ? "gold" : ""}`}
            onClick={() => {
              setVolumeOpen(false);
              if (expanded) changeSize(false);
              setQueueOpen(!queueOpen);
            }}
            aria-expanded={queueOpen}
            aria-label="Show playback queue"
          >
            <ListMusic size={21} />
          </button>
          <RainControl
            playing={Boolean(current && selected && playing && !error)}
            onOpen={() => {
              setQueueOpen(false);
              setVolumeOpen(false);
            }}
          />
          <button
            type="button"
            className="icon-button more-playback"
            aria-label="More playback options"
            popoverTarget="story-options"
            onClick={() => {
              setQueueOpen(false);
              setVolumeOpen(false);
            }}
          >
            <Ellipsis size={18} />
          </button>
          <div
            className="story-options"
            id="story-options"
            popover="auto"
            onClick={(e) => e.currentTarget.hidePopover()}
          >
            <button onClick={() => toggle("favorites", story.id)}>
              <Heart size={17} fill={saved ? "currentColor" : "none"} />
              {saved ? "Unlike" : "Like"}
            </button>
            <button onClick={() => shareStory(story)}>
              <Share2 size={17} />
              Share
            </button>
            <a
              href={watchOnYouTube(story, elapsed)}
              target="_blank"
              rel="noreferrer"
              onClick={() => {
                if (ready && playing) player.current?.pauseVideo();
              }}
            >
              <Youtube size={18} />
              Listen on YouTube
            </a>
          </div>
          <VolumeControl {...{volume,hardwareVolume,volumeOpen,setVolumeOpen,setQueueOpen,setVolume,ready,player}}/>
          <button className="icon-button" onClick={close} aria-label="Close player">
            <X size={18} />
          </button>
        </div>
        {queueOpen ? (
          <div className="queue-panel">
            <button
              className="icon-button queue-close"
              aria-label="Close queue"
              onClick={() => setQueueOpen(false)}
            >
              <X size={18} />
            </button>
            <h3>
              Queue <span className="muted">{queue.length} stories</span>
            </h3>
            {queue.map((id, i) => {
              const s = stories.find((s) => s.id === id);
              return s ? (
                <div
                  className="queue-row"
                  draggable
                  onDragStart={() => {
                    drag.current = i;
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (drag.current === null) return;
                    const next = [...queue];
                    const [item] = next.splice(drag.current, 1);
                    next.splice(i, 0, item);
                    updateQueue(next);
                    drag.current = null;
                  }}
                  key={id}
                >
                  <GripVertical size={16} />
                  <button
                    onClick={() => {
                      play(id, queue);
                      setQueueOpen(false);
                    }}
                    className={id === story.id ? "gold" : ""}
                  >
                    {s.title}
                  </button>
                  <button
                    className="icon-button"
                    disabled={i === 0}
                    onClick={() => {
                      const next = [...queue];
                      [next[i - 1], next[i]] = [next[i], next[i - 1]];
                      updateQueue(next);
                    }}
                    aria-label={`Move ${s.title} up`}
                  >
                    <ChevronUp size={16} />
                  </button>
                  <button
                    className="icon-button"
                    disabled={id === story.id}
                    onClick={() => updateQueue(queue.filter((x) => x !== id))}
                    aria-label={`Remove ${s.title} from queue`}
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : null;
            })}
          </div>
        ) : null}
      </div>
    </section>
  );
}
