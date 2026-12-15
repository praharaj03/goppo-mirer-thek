"use client";
import { useEffect, type RefObject } from "react";
import { create } from "zustand";
import { useLibrary, useMember } from "@/lib/store";
import { timerState } from "@/lib/listening";
import type { Story } from "@/lib/types";
import type { MediaPlayer } from "./youtube";
import { navigate } from "./queue";

export const useSleep = create<{ until: number | "episode" | null }>(() => ({ until: null }));
export function stopAtEnd() {
  if (!timerState(useSleep.getState().until, Date.now(), true).stop) return false;
  useSleep.setState({ until: null });
  return true;
}
export function useSleepTimer(
  player: RefObject<MediaPlayer | null>,
  active: boolean,
  audio: boolean,
  ready: boolean,
) {
  const until = useSleep((s) => s.until);
  useEffect(() => {
    if (typeof until !== "number") return;
    let element: HTMLMediaElement | undefined,
      level = 1;
    const restore = () => {
      if (element) element.volume = level;
    };
    const tick = () => {
      const { stop, gain } = timerState(until, Date.now(), false);
      const p = player.current;
      if (stop) {
        if (active && !ready) return;
        p?.pauseVideo();
        restore();
        useSleep.setState({ until: null });
        return;
      }
      if (audio && ready && p && gain < 1) {
        const media = p.getIframe();
        if (media instanceof HTMLAudioElement) {
          if (!element) {
            element = media;
            level = element.volume;
          }
          media.volume = gain * level;
        }
      }
    };
    const timer = setInterval(tick, 500);
    document.addEventListener("visibilitychange", tick);
    tick();
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
      restore();
    };
  }, [until, player, active, audio, ready]);
}
export function useMediaSession(
  player: RefObject<MediaPlayer | null>,
  story: Story | undefined,
  audio: boolean,
  ready: boolean,
) {
  useEffect(() => {
    if (!story || !ready) return;
    const p = player.current;
    if (!p) return;
    if (!audio) {
      const pause = () => {
        if (document.hidden) p.pauseVideo();
      };
      document.addEventListener("visibilitychange", pause);
      pause();
      return () => document.removeEventListener("visibilitychange", pause);
    }
    if (!("mediaSession" in navigator) || typeof MediaMetadata === "undefined") return;
    const session = navigator.mediaSession;
    session.metadata = new MediaMetadata({
      title: story.title,
      artist: "Goppo Mir-er Thek",
      artwork: [{ src: story.thumbnail }],
    });
    const handlers: Partial<Record<MediaSessionAction, MediaSessionActionHandler>> = {
      play: () => p.playVideo(),
      pause: () => p.pauseVideo(),
      previoustrack: () => navigate(-1),
      nexttrack: () => navigate(1),
      seekto: ({ seekTime }) => {
        if (seekTime != null) p.seekTo(seekTime, true);
      },
    };
    const actions = Object.keys(handlers) as MediaSessionAction[];
    for (const action of actions)
      try {
        session.setActionHandler(action, handlers[action]!);
      } catch {
        /* unsupported device action */
      }
    return () => {
      session.metadata = null;
      for (const action of actions)
        try {
          session.setActionHandler(action, null);
        } catch {}
    };
  }, [audio, ready, story, player]);
}
// Count advancing playback intervals only. Seeking, buffering and tab suspension add no skipped time.
export function audioMeter(id: string) {
  const session = crypto.randomUUID();
  let previous = -1,
    last = 0,
    pending = 0,
    started = true,
    bucket = "";
  const flush = (finished = false) => {
    const { data, patch } = useLibrary.getState();
    if (!useMember.getState().signedIn || !data.consent || !data.wrapped) {
      pending = 0;
      previous = -1;
      return;
    }
    if (!pending && !finished) return;
    const sessions = [...(data.sessions || [])];
    const index = sessions.findIndex((s) => s.session === session && s.date === bucket);
    if (index < 0 && !pending) return;
    if (index < 0) sessions.push({ session, id, seconds: pending, date: bucket, started, finished });
    else
      sessions[index] = {
        ...sessions[index],
        seconds: sessions[index].seconds + pending,
        finished: sessions[index].finished || finished,
      };
    pending = 0;
    started = false;
    patch({ sessions: sessions.slice(-3000) });
  };
  function sample(pos: number, playing: boolean) {
    const { data } = useLibrary.getState();
    if (!useMember.getState().signedIn || !data.consent || !data.wrapped) {
      pending = 0;
      previous = -1;
      return;
    }
    const now = Date.now();
    const hour = new Date(now).toISOString().slice(0, 13) + ":00:00.000Z";
    if (bucket !== hour) {
      if (bucket) flush();
      bucket = hour;
    }
    if (
      playing &&
      previous >= 0 &&
      pos > previous &&
      pos - previous < 3 &&
      now - last >= 700 &&
      now - last < 1800
    )
      pending++;
    previous = playing ? pos : -1;
    last = now;
    if (pending >= 15) flush();
  }
  return { sample, flush };
}

export function fading() {
  const until = useSleep.getState().until;
  return typeof until === "number" && until - Date.now() <= 12000;
}
