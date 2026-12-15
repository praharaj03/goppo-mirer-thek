"use client";
import { useState, useEffect } from "react";
import type { Entry } from "@/lib/community";
import type { Role } from "@/lib/roles";
import { date } from "@/lib/utils";
export interface OverviewData {
  role: Role;
  pending: number | null;
  reports: number | null;
  revisions: {
    _id: string;
    actor: string;
    stage: string;
    videoId: string;
    metadata: Record<string, unknown>;
    createdAt: string;
  }[];
  audit: {
    _id: string;
    actor: string;
    operation: string;
    target: string;
    result: string;
    createdAt: string;
  }[];
  insights: null | {
    users: number | null;
    active: number;
    enabled: number;
    popular: [string, number][];
    genres: [string, number][];
  };
  services: Record<string, string> | null;
}
export function Overview({ data }: { data: OverviewData }) {
  const { insights, services, audit, pending, reports } = data;
  return (
    <>
      {pending !== null && (
        <div className="panel">
          <h2>Open items</h2>
          <p>
            {pending} community items awaiting moderation · {reports} unresolved contacts
          </p>
        </div>
      )}
      {insights && (
        <div className="panel">
          <h2>GMT activity</h2>
          <p>
            {insights.users ?? "Unavailable"} registered · {insights.active} libraries updated in 30 days ·{" "}
            {insights.enabled} Wrapped opt-ins
          </p>
          <p>
            Retained listening time shared by opted-in members. These are first-party playback samples. A
            story may contribute to several genres.
          </p>
          <div className="two-column">
            {(["popular", "genres"] as const).map((key) => (
              <div key={key}>
                <h3>{key === "popular" ? "Stories" : "Genres"}</h3>
                {insights[key].length ? (
                  insights[key].map(([name, seconds], i) => (
                    <p key={i}>
                      {name} · {Math.round(seconds / 60)} min
                    </p>
                  ))
                ) : (
                  <p>No samples available.</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      {services && (
        <div className="panel">
          <h2>Services</h2>
          {Object.entries(services).map(([key, value]) => (
            <p key={key}>
              {key} · {value}
            </p>
          ))}
          <details>
            <summary>Recent administrative operations</summary>
            {audit.map((a) => (
              <p key={a._id}>
                {date(a.createdAt)} · {a.actor} · {a.operation} · {a.target} · {a.result}
              </p>
            ))}
          </details>
        </div>
      )}
    </>
  );
}
type Row = Entry & { reports: number; version: string };
export function Moderation({ refresh }: { refresh: () => void }) {
  const [items, set] = useState<Row[]>([]),
    [error, warn] = useState(""),
    [revision, reload] = useState(0);
  useEffect(() => {
    fetch("/api/admin/community", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw Error();
        set(await r.json());
      })
      .catch(() => warn("Unable to load moderation queue."));
  }, [revision]);
  async function apply({ id, version }: Row, status: string) {
    try {
      const r = await fetch("/api/admin/community", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, version, status }),
      });
      if (!r.ok) throw Error((await r.json()).error);
      warn("");
      refresh();
    } catch (e) {
      warn((e as Error).message);
    } finally {
      reload((v) => v + 1);
    }
  }
  return (
    <section className="panel">
      <h2>Review submissions</h2>
      {error && <p role="alert">{error}</p>}
      {items.length === 0 && <p>No items in the queue.</p>}
      {items.map((row) => (
        <article key={row.id} className="comment">
          <strong>
            {row.kind} · {row.title || row.storyId} {row.author} {row.genre}
          </strong>
          {row.kind === "playlist" && (
            <a className="gold" href={"/playlist/" + row.storyId}>
              {" "}
              Inspect shelf
            </a>
          )}
          {row.kind === "review" && (
            <a className="gold" href={"/story/" + row.storyId}>
              {" "}
              Inspect story · {row.rating}/5 {row.spoiler ? "Spoiler" : ""}
            </a>
          )}
          <p>{row.body}</p>
          <small>
            {row.status} · {row.reports} reports
          </small>
          <div className="form-actions">
            <button
              className="button button-gold"
              onClick={() => apply(row, row.kind === "playlist" ? "closed" : "published")}
            >
              {row.kind === "playlist" ? "Dismiss report" : "Publish"}
            </button>
            <button className="button button-outline" onClick={() => apply(row, "hidden")}>
              {row.kind === "playlist" ? "Hide shelf" : "Hide submission"}
            </button>
          </div>
        </article>
      ))}
    </section>
  );
}
