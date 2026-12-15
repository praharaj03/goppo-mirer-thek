"use client";
import { seriesProgress } from "@/lib/listening";
import { useLibrary, usePlayer } from "@/lib/store";
import { useCatalog } from "./providers";
import Link from "./ui/navigation-link";
export function SeriesProgress({ name }: { name: string }) {
  const { stories } = useCatalog(),
    { data, toggle } = useLibrary(),
    play = usePlayer((s) => s.play);
  const { entries, remaining, count, next, percent } = seriesProgress(stories, name, data.completed);
  const followed = !!data.followedSeries?.includes(name);
  if (!entries.length) return null;
  return (
    <section className="panel">
      <h2>{name}</h2>
      <p>
        {count} of {entries.length} completed · {remaining.length} remaining · {percent}%
      </p>
      <progress
        style={{ width: "100%", accentColor: "var(--gold)" }}
        aria-label="Series completion"
        max={100}
        value={percent}
      />
      <div className="form-actions">
        {next && (
          <button
            className="button button-gold"
            onClick={() =>
              play(
                next.id,
                remaining.map((s) => s.id),
              )
            }
          >
            {count ? "Continue series" : "Start series"}
          </button>
        )}
        <button
          className="button button-outline"
          aria-pressed={followed}
          onClick={() => toggle("followedSeries", name)}
        >
          {followed ? "Following series" : "Follow series"}
        </button>
      </div>
      {next && (
        <Link className="gold" href={"/story/" + next.slug}>
          Up next · {next.title}
        </Link>
      )}
      <p>
        {entries.every((s) => s.seriesOrder != null)
          ? "Editorial order"
          : "Ordered by available publication dates"}
      </p>
    </section>
  );
}
