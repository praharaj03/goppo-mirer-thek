import { useEffect, useState } from "react";
import type { Story } from "@/lib/types";
import { toast } from "sonner";
import { usePlayer } from "@/lib/store";
import { browse } from "../browse";
// Keep only the visible route and the active queue. Avoid a round-trip on a user play gesture.
let visible: Story[] = [];
export function registerPage(items: Story[]) {
  visible = items;
  return () => {
    if (visible === items) visible = [];
  };
}
export function useQueueStories(
  previews: Story[],
  current: string | null,
  activeQueue: string[],
  requestId: number,
  close: () => void,
) {
  const [extra, setExtra] = useState<Story[]>([]);
  const wanted = new Set(activeQueue);
  const local = current ? visible.filter((s) => s.id === current || wanted.has(s.id)) : [];
  const stories = [...previews, ...extra, ...local];
  useEffect(() => {
    if (!current) return;
    const saved = new Set([...previews, ...extra].map((s) => s.id));
    const additions = local.filter((s) => !saved.has(s.id));
    if (additions.length)
      setExtra((prev) => [...prev.filter((s) => wanted.has(s.id) || s.id === current), ...additions]);
    const known = new Set(stories.map((s) => s.id));
    const ids = [...new Set([current, ...activeQueue])].filter((id) => !known.has(id));
    if (!ids.length) return;
    const controller = new AbortController();
    void (async () => {
      for (let i = 0; i < ids.length; i += 100) {
        const items = await browse<Story[]>({ kind: "ids", ids: ids.slice(i, i + 100) }, controller.signal);
        if (!i && !known.has(current) && !items.some((s) => s.id === current)) throw Error();
        setExtra((prev) => [...prev.filter((s) => wanted.has(s.id) || s.id === current), ...items]);
      }
    })().catch(() => {
      if (!controller.signal.aborted) {
        toast.error("Could not load this queue.");
        if (!known.has(current)) close();
      }
    });
    return () => controller.abort();
  }, [current, activeQueue, requestId, close]);

  return stories;
}
export const navigate = (delta: number) => {
  const state = usePlayer.getState(),
    i = state.queue.indexOf(state.current || "");
  const next = state.queue[i + delta];
  if (next) state.play(next, state.queue);
};
