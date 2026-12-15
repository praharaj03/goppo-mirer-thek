"use client";
import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { useLibrary, useMember, requireLibrary } from "@/lib/store";
import { summarize } from "@/lib/listening";
import type { Story } from "@/lib/types";
import { browse } from "./browse";
import { PageHeading } from "./shared";
import Link from "./ui/navigation-link";

export function Wrapped() {
  const { data, patch } = useLibrary(),
    signedIn = useMember((s) => s.signedIn);
  const [month, select] = useState(new Date().toISOString().slice(0, 7)),
    [year, annual] = useState(false);
  const [catalog, setCatalog] = useState<Story[]>([]);
  const active = signedIn && data.consent && data.wrapped;
  const period = year ? month.slice(0, 4) : month;
  const sessions = active ? data.sessions || [] : [];
  const key = JSON.stringify([
    ...new Set(sessions.filter((s) => s.date.startsWith(period)).map((s) => s.id)),
  ]);
  useEffect(() => {
    const ids: string[] = JSON.parse(key);
    const controller = new AbortController();
    setCatalog([]);
    void (async () => {
      for (let i = 0; i < ids.length; i += 100) {
        const items = await browse<Story[]>({ kind: "ids", ids: ids.slice(i, i + 100) }, controller.signal);
        if (!controller.signal.aborted) setCatalog((prev) => [...prev, ...items]);
      }
    })().catch(() => {
      if (!controller.signal.aborted) toast.info("Some credits could not be loaded.");
    });
    return () => controller.abort();
  }, [key]);
  const summary = summarize(sessions, catalog, period);
  const time = (n: number) => Math.floor(n / 60) + " min " + (n % 60) + " sec";
  const cards = [
    ["Listening time", time(summary.seconds)],
    ["Stories started", summary.started],
    ["Stories finished", summary.finished],
    ["Longest session", time(summary.longest)],
    ["Longest streak", summary.streak + " days"],
    ["Most active (UTC)", summary.period],
    ["Top genre", summary.genre],
    ["Top author", summary.author],
    ["Top credited voice", summary.artist],
    ["Top character", summary.character],
    ["Listening personality", summary.personality],
    ["Goal", summary.finished >= data.goal ? "Reached " + data.goal + " stories" : undefined],
  ].filter(([, v]) => v !== undefined);
  const share = async () => {
    const text = ["GMT Wrapped · " + period, ...cards.map(([k, v]) => k + " · " + v)].join("\n");
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1400;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#121212";
      ctx.fillRect(0, 0, 1080, 1400);
      ctx.fillStyle = "#d4af37";
      ctx.font = "bold 58px Inter";
      ctx.fillText("GMT Wrapped · " + period, 70, 110);
      cards.forEach(([label, value], i) => {
        ctx.font = "30px Inter";
        ctx.fillStyle = "#b3b3b3";
        ctx.fillText(String(label), 70, 200 + i * 96);
        ctx.fillStyle = "#fff";
        ctx.font = "bold 38px Inter";
        ctx.fillText(String(value), 70, 244 + i * 96, 920);
      });
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
      if (!blob) throw Error();
      const file = new File([blob], "gmt-wrapped-" + period + ".png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text });
      else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(file);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast.error("Sharing unavailable.");
    }
  };
  return (
    <>
      <PageHeading
        title="GMT Wrapped"
        eyebrow="YOUR LISTENING JOURNAL"
        description="Only signed-in playback of authorized audio counts. GMT records listening intervals in UTC. YouTube plays and past progress are excluded."
      />
      <section className="panel">
        <label className="switch-row">
          Record listening time for Wrapped
          <small>
            Requires Remember my place. Includes your listening time in aggregate staff statistics.
          </small>
          <input
            type="checkbox"
            checked={!!active}
            onChange={(e) => {
              if (!requireLibrary()) return;
              if (!data.consent) {
                toast.info("Enable Remember my place in Settings first.");
                return;
              }
              patch({ wrapped: e.target.checked });
            }}
          />
        </label>
        <Link className="gold" href="/settings">
          Listening preferences
        </Link>
        {signedIn && (
          <button
            className="button button-ghost"
            onClick={() => {
              if (confirm("Delete all Wrapped sessions, progress and completion marks?"))
                patch({ sessions: [], history: [], completed: [], wrapped: false, consent: false });
            }}
          >
            Delete listening data
          </button>
        )}
      </section>
      {active && (
        <>
          <div className="filter-bar">
            <input
              type="month"
              className="filter-select"
              aria-label="Summary month"
              value={month}
              onChange={(e) => {
                if (e.target.value) select(e.target.value);
              }}
            />
            <label className="tag">
              <input type="checkbox" checked={year} onChange={(e) => annual(e.target.checked)} /> Whole year
            </label>
          </div>
          {summary.seconds ? (
            <>
              <h2>{period}</h2>
              <div className="stats-grid">
                {cards.map(([k, v], i) => (
                  <motion.div
                    className="stat-card"
                    key={String(k) + period}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.04 }}
                  >
                    <span>{k}</span>
                    <strong style={{ fontSize: "1.25rem", overflowWrap: "anywhere" }}>{v}</strong>
                  </motion.div>
                ))}
              </div>
              <button className="button button-gold" onClick={share}>
                Share summary card
              </button>
            </>
          ) : (
            <p>No consented listening sessions for this period yet.</p>
          )}
        </>
      )}
    </>
  );
}
