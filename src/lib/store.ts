"use client";
import { fullNames } from "./people";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { LibraryData, PersonalPlaylist, Progress } from "./types";
export const emptyLibrary: LibraryData = {
  favorites: [],
  watchLater: [],
  completed: [],
  history: [],
  playlists: [],
  favoritePlaylists: [],
  notes: {},
  ratings: {},
  bookmarks: [],
  interests: [],
  savedAuthors: [],
  savedArtists: [],
  goal: 12,
  consent: false,
  notifications: false,
  lastSeen: null,
};
function restoreLibrary(data?: Partial<LibraryData>): LibraryData {
  return {
    ...emptyLibrary,
    ...data,
    savedArtists: fullNames("artists", data?.savedArtists || []),
    savedAuthors: fullNames("authors", data?.savedAuthors || []),
  };
}
// Anonymous playback and device preferences remain available before sign-in.
export const useMember = create<{ signedIn: boolean; prompt: boolean; configured: boolean }>(() => ({
  signedIn: false,
  prompt: false,
  configured: false,
}));
export function requireLibrary() {
  const access = useMember.getState();
  if (access.signedIn) return true;
  if (access.configured) useMember.setState({ prompt: true });
  else useNotice.getState().show("Sign-in is unavailable right now.");
  return false;
}
interface LibraryStore {
  data: LibraryData;
  revision: number;
  ready: boolean;
  cloudOwner: string | null;
  setReady: () => void;
  replace: (data: LibraryData, revision?: number, owner?: string | null) => void;
  setRevision: (revision: number) => void;
  patch: (partial: Partial<LibraryData>) => void;
  toggle: (
    key:
      | "favorites"
      | "watchLater"
      | "completed"
      | "interests"
      | "savedAuthors"
      | "savedArtists"
      | "favoritePlaylists",
    id: string,
  ) => void;
  progress: (value: Progress) => void;
  playlist: (value: PersonalPlaylist) => void;
  removePlaylist: (id: string) => void;
  clear: () => void;
}
export const useLibrary = create<LibraryStore>()(
  persist(
    (set) => ({
      data: emptyLibrary,
      revision: 0,
      ready: false,
      cloudOwner: null,
      setReady: () => set({ ready: true }),
      replace: (data, revision = 0, owner) =>
        set((state) => ({
          data: restoreLibrary(data),
          revision,
          cloudOwner: owner === undefined ? state.cloudOwner : owner,
        })),
      setRevision: (revision) => set({ revision }),
      patch: (partial) => {
        if (
          Object.keys(partial).some(
            (key) => !["consent", "notifications", "lastSeen", "goal", "interests"].includes(key),
          ) &&
          !requireLibrary()
        )
          return;
        set((s) => ({ data: { ...s.data, ...partial } }));
      },
      toggle: (key, id) => {
        if (key !== "interests" && !requireLibrary()) return;
        set((s) => ({
          data: {
            ...s.data,
            [key]: s.data[key].includes(id) ? s.data[key].filter((x) => x !== id) : [...s.data[key], id],
          },
        }));
      },
      progress: (value) =>
        set((s) =>
          useMember.getState().signedIn && s.data.consent
            ? {
                data: {
                  ...s.data,
                  history: [value, ...s.data.history.filter((p) => p.id !== value.id)].slice(0, 3000),
                  completed:
                    value.completed && !s.data.completed.includes(value.id)
                      ? [...s.data.completed, value.id]
                      : s.data.completed,
                },
              }
            : s,
        ),
      playlist: (value) =>
        requireLibrary() &&
        set((s) => ({
          data: { ...s.data, playlists: [...s.data.playlists.filter((p) => p.id !== value.id), value] },
        })),
      removePlaylist: (id) =>
        requireLibrary() &&
        set((s) => ({ data: { ...s.data, playlists: s.data.playlists.filter((p) => p.id !== id) } })),
      clear: () => {
        try {
          localStorage.removeItem("gmt-browser-alerts");
          localStorage.removeItem("gmt-delivered-releases");
        } catch { /* Storage may be disabled. */ }
        set({ data: { ...emptyLibrary }, revision: 0, cloudOwner: null });
      },
    }),
    {
      name: "gmt-library-v1",
      version: 1,
      partialize: (s) => ({ data: s.data, revision: s.revision, cloudOwner: s.cloudOwner }),
      merge: (persisted, current) => {
        const saved = persisted as Partial<LibraryStore> | undefined;
        return { ...current, cloudOwner: saved?.cloudOwner ?? null,
          revision: saved?.revision ?? 0, data: restoreLibrary(saved?.data) };
      },
      onRehydrateStorage: () => (state) => state?.setReady(),
    },
  ),
);
interface PlayerStore {
  current: string | null;
  queue: string[];
  requestId: number;
  startAt: number | null;
  play: (id: string, queue?: string[], startAt?: number) => void;
  setQueue: (queue: string[]) => void;
  close: () => void;
}
export const usePlayer = create<PlayerStore>((set) => ({
  current: null,
  queue: [],
  requestId: 0,
  startAt: null,
  play: (id, queue, startAt) =>
    set((s) => ({
      current: id,
      queue: queue || [...new Set([id, ...s.queue])],
      requestId: s.requestId + 1,
      startAt: startAt ?? null,
    })),
  setQueue: (queue) => set({ queue }),
  close: () => set({ current: null }),
}));
export const useNotice = create<{ message: string; show: (message: string) => void; dismiss: () => void }>(
  (set) => ({ message: "", show: (message) => set({ message }), dismiss: () => set({ message: "" }) }),
);
