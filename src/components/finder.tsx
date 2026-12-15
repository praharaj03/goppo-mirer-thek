"use client";
import { useState } from "react";
import Link from "./ui/navigation-link";
import { useLibrary } from "@/lib/store";
import type { StoryFilters } from "@/lib/discovery";
import type { findStories } from "@/lib/finder";
export function Finder({ query, filters }: { query: string; filters: StoryFilters }) {
  const [results, setResults] = useState<ReturnType<typeof findStories>>(),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const data = useLibrary((s) => s.data);
  async function search(enhance = false) {
    setBusy(true);
    setMessage("");
    try {
      const seed =
        data.consent && data.personalized !== false && /similar|last listened|মতো|মতন/i.test(query)
          ? data.history[0]?.id
          : undefined;
      const r = await fetch("/api/finder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q: query, seed, filters, enhance }),
      });
      if (!r.ok) throw Error();
      const body = await r.json();
      setResults(body.results);
      if (enhance && !body.enhanced) setMessage("Semantic service unavailable. Showing local matches.");
    } catch {
      setMessage("Finder unavailable. The standard search below is still available.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div style={{ marginBlock: 12 }}>
      <button
        className="button button-outline button-sm"
        disabled={busy || query.trim().length < 2 || query.length > 250}
        onClick={() => search()}
      >
        GMT Story Finder
      </button>
      {results && (
        <div className="panel">
          <p>
            {results.length
              ? "Matches from this catalog"
              : "No matching stories. Try fewer filters or a different time limit."}
          </p>
          {results.map((r) => (
            <Link className="switch-row" key={r.id} href={"/story/" + r.slug}>
              <span>
                {r.title}
                <small>{r.why}</small>
              </span>
            </Link>
          ))}
          <button className="button button-ghost button-sm" disabled={busy} onClick={() => search(true)}>
            Send query to configured AI for semantic matches
          </button>
          <button
            className="button button-ghost button-sm"
            onClick={() => {
              setResults(undefined);
              setMessage("");
            }}
          >
            Close
          </button>
        </div>
      )}
      <span role="status">{busy ? "Finding stories…" : message}</span>
    </div>
  );
}
