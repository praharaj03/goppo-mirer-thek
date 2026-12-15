"use client";
import { useState, useRef } from "react";
import type { Story } from "@/lib/types";
import type { Entity } from "@/lib/universe";
import Link from "./ui/navigation-link";
import { PageHeading } from "./shared";
import styles from "./universe.module.css";

export function Universe({
  nodes,
  timeline,
}: {
  nodes: Entity[];
  timeline: Pick<Story, "id" | "title" | "slug" | "publishedAt" | "source">[];
}) {
  const [selected, choose] = useState(nodes.find((n) => n.kind === "Character")?.key);
  const [query, search] = useState(""),
    [kind, filter] = useState(""),
    [list, toggle] = useState(false);
  const [zoom, scale] = useState(1),
    [offset, pan] = useState([0, 0]),
    [limit, more] = useState(24);
  const drag = useRef<number[] | null>(null);
  const results = nodes.filter(
    (n) =>
      (!kind || n.kind === kind) &&
      n.name.toLowerCase().normalize().includes(query.toLowerCase().trim().normalize()),
  );
  const focus = results.find((n) => n.key === selected) || results[0];
  const ids = new Set(focus?.ids);
  const neighbors = nodes
    .filter((n) => n !== focus && n.ids.some((id) => ids.has(id)))
    .sort((a, b) => Number(a.kind === "Story") - Number(b.kind === "Story"));
  const select = (n: Entity) => {
    choose(n.key);
    search("");
    filter("");
    scale(1);
    pan([0, 0]);
    more(24);
  };
  return (
    <>
      <PageHeading
        eyebrow="সাহিত্যের জগৎ"
        title="Literary Universe"
        description="Follow a thread between stories, writers and voices. Each connection comes from a shared recording."
      />
      <div className="filter-bar">
        <input
          className="filter-select"
          aria-label="Search connections"
          placeholder="Find a name or story"
          value={query}
          onChange={(e) => {
            search(e.target.value);
            choose(undefined);
          }}
        />
        <select
          aria-label="Connection type"
          className="filter-select"
          value={kind}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All connections</option>
          {[...new Set(nodes.map((n) => n.kind))].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <select
          className="filter-select"
          style={{ maxWidth: "100%" }}
          aria-label="Explore connection"
          value={focus?.key || ""}
          onChange={(e) => choose(e.target.value)}
        >
          {results.map((n) => (
            <option key={n.key} value={n.key}>
              {n.name} · {n.kind}
            </option>
          ))}
        </select>
        <button className={"button button-outline button-sm " + styles.graph} onClick={() => toggle(!list)}>
          {list ? "Graph view" : "List view"}
        </button>
      </div>
      {!focus ? (
        <p role="status">No matching credits.</p>
      ) : (
        <>
          <section className="panel">
            <span className="eyebrow">{focus.kind}</span>
            <h2>{focus.name}</h2>
            {!list && (
              <div className={styles.graph}>
                <div className="form-actions">
                  {[-1, 1].map((d) => (
                    <button
                      key={d}
                      aria-label={d === 1 ? "Zoom in" : "Zoom out"}
                      className="button button-outline button-sm"
                      onClick={() => scale(Math.min(2, Math.max(0.5, zoom + d * 0.2)))}
                    >
                      {d === 1 ? "+" : "−"}
                    </button>
                  ))}
                  <button className="button button-ghost button-sm" onClick={() => select(focus)}>
                    Reset
                  </button>
                </div>
                <svg
                  viewBox="0 0 900 440"
                  aria-label="Connected credits"
                  onPointerDown={(e) => {
                    if (e.target !== e.currentTarget) return;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    drag.current = [e.clientX, e.clientY, ...offset];
                  }}
                  onPointerUp={() => {
                    drag.current = null;
                  }}
                  onPointerCancel={() => {
                    drag.current = null;
                  }}
                  onPointerMove={(e) => {
                    if (!drag.current) return;
                    const [x, y, a, b] = drag.current,
                      k = 900 / e.currentTarget.clientWidth;
                    pan([a + (e.clientX - x) * k, b + (e.clientY - y) * k]);
                  }}
                >
                  <g
                    transform={
                      "translate(" + (450 + offset[0]) + " " + (220 + offset[1]) + ") scale(" + zoom + ")"
                    }
                  >
                    {neighbors.slice(0, 8).map((n, i) => {
                      const angle = (i * Math.PI * 2) / Math.min(8, neighbors.length),
                        x = Math.cos(angle) * 324,
                        y = Math.sin(angle) * 177;
                      return (
                        <g key={n.key}>
                          <line x2={x} y2={y} stroke="var(--gold)" opacity=".45" pointerEvents="none" />
                          <g
                            transform={"translate(" + x + " " + y + ")"}
                            tabIndex={0}
                            role="button"
                            aria-label={n.name}
                            onClick={() => select(n)}
                            onKeyDown={(e) => {
                              if (["Enter", " "].includes(e.key)) {
                                e.preventDefault();
                                select(n);
                              }
                            }}
                          >
                            <title>{n.name}</title>
                            <rect x="-103" y="-33" width="206" height="66" rx="18" fill="var(--surface2)" />
                            <text textAnchor="middle" y="-6" fill="var(--gold)" fontSize="12">
                              {n.kind}
                            </text>
                            <text textAnchor="middle" y="15" fill="var(--text)" fontSize="14">
                              {n.name.length > 24 ? n.name.slice(0, 22) + "…" : n.name}
                            </text>
                          </g>
                        </g>
                      );
                    })}
                    <rect x="-104" y="-30" width="208" height="60" rx="30" fill="var(--gold)" />
                    <text textAnchor="middle" y="5" fill="#121212" fontSize="14">
                      {focus.name.length > 23 ? focus.name.slice(0, 21) + "…" : focus.name}
                    </text>
                  </g>
                </svg>
              </div>
            )}
            <h3>Connected through these stories</h3>
            <div className="tag-row">
              {neighbors.slice(0, limit).map((n) => (
                <button key={n.key} className="tag" onClick={() => select(n)}>
                  {n.kind} · {n.name}
                </button>
              ))}
            </div>
            {neighbors.length > limit && (
              <button className="button button-ghost" onClick={() => more(limit + 24)}>
                More connections
              </button>
            )}
          </section>
          <section className="panel">
            <h2>{focus.kind === "Character" ? "Character timeline" : "Related recordings"}</h2>
            {focus.ids.map((id) => {
              const s = timeline.find((item) => item.id === id);
              return (
                s && (
                  <div key={id} className="switch-row">
                    <Link href={"/story/" + s.slug}>
                      <span>
                        {s.title}
                        <small>{s.publishedAt?.slice(0, 10) || "Release date unavailable"}</small>
                      </span>
                    </Link>
                    <a className="gold" href={s.source} target="_blank" rel="noreferrer">
                      Source
                    </a>
                  </div>
                )
              );
            })}
          </section>
        </>
      )}
    </>
  );
}
