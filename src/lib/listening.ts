import type { ListeningSession, Story } from "./types";
import { storyAuthors } from "./people";

export function seriesProgress(stories: Story[], series: string, completed: string[]) {
  const entries = stories.filter(
    (s) => s.series === series && s.format !== "trailer" && s.format !== "announcement",
  );
  const numbered = entries.every((s) => s.seriesOrder != null);
  entries.sort((a, b) =>
    numbered ? a.seriesOrder! - b.seriesOrder! : (a.publishedAt || "z").localeCompare(b.publishedAt || "z"),
  );
  const remaining = entries.filter((s) => !completed.includes(s.id));
  const count = entries.length - remaining.length;
  return {
    entries,
    remaining,
    count,
    next: remaining[0],
    percent: entries.length ? Math.round((count * 100) / entries.length) : 0,
  };
}

export function timerState(until: number | "episode" | null, now: number, ended: boolean) {
  const left = typeof until === "number" ? until - now : Infinity;
  return { stop: until === "episode" ? ended : left <= 0, gain: Math.max(0, Math.min(1, left / 12000)) };
}
export function summarize(sessions: ListeningSession[], catalog: Story[], period: string) {
  const items = sessions.filter((s) => s.date.startsWith(period) && s.seconds > 0);
  const ids = new Set(items.filter((s) => s.started).map((s) => s.id));
  const finished = new Set(items.filter((s) => s.finished).map((s) => s.id));
  const days = [...new Set(items.map((s) => s.date.slice(0, 10)))].sort();
  let streak = 0,
    run = 0,
    prev = 0;
  for (const d of days) {
    const day = Date.parse(d);
    run = day - prev === 86400000 ? run + 1 : 1;
    prev = day;
    streak = Math.max(run, streak);
  }
  const byId = new Map(catalog.map((s) => [s.id, s]));
  const totals = new Map<string, number>();
  for (const item of items) totals.set(item.session, (totals.get(item.session) || 0) + item.seconds);
  function top(names: (s: Story | undefined, session: ListeningSession) => string[]) {
    const ranking = new Map<string, number>();
    for (const item of items)
      for (const n of names(byId.get(item.id), item)) ranking.set(n, (ranking.get(n) || 0) + item.seconds);
    return [...ranking].sort((a, b) => b[1] - a[1])[0]?.[0];
  }
  const genre = top((s) => s?.genres || []);
  return {
    seconds: items.reduce((n, s) => n + s.seconds, 0),
    started: ids.size,
    finished: finished.size,
    streak,
    longest: Math.max(0, ...totals.values()),
    genre,
    author: top((s) => (s ? storyAuthors(s) : [])),
    artist: top((s) => s?.artists || []),
    character: top((s) => (s?.character ? [s.character] : [])),
    period: top((_, s) => [
      ["Night", "Morning", "Afternoon", "Evening"][Math.floor(Number(s.date.slice(11, 13)) / 6)],
    ]),
    personality: ids.size >= 3 && genre ? genre + " listener" : undefined,
  };
}
