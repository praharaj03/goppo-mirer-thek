"use client";
import { useEffect, useState } from "react";
import type { Entry } from "@/lib/community";
import { requireLibrary } from "@/lib/store";
import { toast } from "sonner";
async function mutate(method: string, value: unknown) {
  if (!requireLibrary()) return false;
  try {
    const r = await fetch("/api/community", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(value),
    });
    if (!r.ok) throw Error((await r.json()).error);
    return true;
  } catch (e) {
    toast.error(e instanceof Error ? e.message : "Please try again.");
    return false;
  }
}
export function ReportPlaylist({ id }: { id: string }) {
  const [open, set] = useState(false);
  return open ? (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (
          await mutate("POST", {
            kind: "playlist",
            storyId: id,
            body: new FormData(e.currentTarget).get("reason"),
          })
        ) {
          toast.success("Sent for moderation.");
          set(false);
        }
      }}
    >
      <label>
        Report a problem
        <textarea name="reason" className="form-input" minLength={5} maxLength={2000} required />
      </label>
      <button className="button button-outline">Send report</button>
      <button type="button" className="button button-ghost" onClick={() => set(false)}>
        Cancel
      </button>
    </form>
  ) : (
    <button className="button button-ghost" onClick={() => requireLibrary() && set(true)}>
      Report shelf
    </button>
  );
}
export function Community({ storyId }: { storyId?: string }) {
  const [entries, set] = useState<Entry[]>([]),
    [page, go] = useState(1),
    [more, show] = useState(false),
    [edit, choose] = useState<Entry | null>(null),
    [version, reload] = useState(0),
    [status, message] = useState("Loading…"),
    [busy, save] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    message("Loading…");
    fetch("/api/community?page=" + page + (storyId ? "&story=" + encodeURIComponent(storyId) : ""), {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((data) => {
        if (!controller.signal.aborted) {
          set(data.entries);
          show(data.more);
          message(data.offline ? "Community submissions are currently unavailable." : "");
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) message("Unable to load submissions.");
      });
    return () => controller.abort();
  }, [storyId, page, version]);
  async function action(id: string, action: string) {
    if (action === "delete" && !window.confirm("Delete this submission permanently?")) return;
    save(true);
    if (await mutate("PATCH", { id, action })) {
      choose(null);
      reload((n) => n + 1);
    }
    save(false);
  }
  return (
    <section className="panel" style={{ marginTop: 24, overflowWrap: "anywhere" }}>
      <h2>{storyId ? "Listener reviews" : "Fan suggestions"}</h2>
      <p>
        {storyId
          ? "Public reviews are moderated separately from your private ratings."
          : "Suggestions and votes are from listeners. They do not represent official announcements or production plans."}{" "}
        Please keep personal details out of submissions.
      </p>
      {status ? (
        <p role="status">{status}</p>
      ) : (
        <>
          <form
            key={edit?.id || "new"}
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget,
                values = Object.fromEntries(new FormData(form));
              save(true);
              if (
                await mutate(
                  "POST",
                  storyId
                    ? {
                        kind: "review",
                        storyId,
                        rating: Number(values.rating),
                        spoiler: !!values.spoiler,
                        body: values.body,
                      }
                    : { kind: "request", ...values },
                )
              ) {
                toast.success("Submitted for moderation.");
                form.reset();
                choose(null);
                go(1);
                reload((n) => n + 1);
              }
              save(false);
            }}
          >
            {storyId ? (
              <>
                <label className="form-label">
                  Public rating
                  <select name="rating" className="filter-select" defaultValue={edit?.rating || ""} required>
                    <option value="">Choose stars</option>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} / 5
                      </option>
                    ))}
                  </select>
                </label>
                <label className="switch-row">
                  Contains spoilers
                  <input type="checkbox" name="spoiler" defaultChecked={edit?.spoiler} />
                </label>
              </>
            ) : (
              <div className="admin-grid">
                {["title", "author", "genre"].map((name) => (
                  <label key={name} className="form-label">
                    {name === "title" ? "Story name" : name === "author" ? "Author" : "Genre"}
                    <input name={name} className="form-input" required minLength={2} maxLength={150} />
                  </label>
                ))}
              </div>
            )}
            <label className="form-label">
              {storyId ? "Your review" : "Why recommend it?"}
              <textarea
                name="body"
                className="form-input"
                defaultValue={edit?.body}
                required
                minLength={5}
                maxLength={2000}
              />
            </label>
            <button className="button button-gold button-sm" disabled={busy}>
              {storyId ? "Submit or replace my review" : "Suggest a story"}
            </button>
            {edit && (
              <button type="button" className="button button-ghost" onClick={() => choose(null)}>
                Cancel edit
              </button>
            )}
          </form>
          {entries.map((row) => (
            <article key={row.id} className="comment">
              <strong>
                {storyId ? row.rating + " / 5" : row.title + " · " + row.author + " · " + row.genre}
              </strong>{" "}
              · {row.status}
              {row.spoiler ? (
                <details>
                  <summary>Show spoiler</summary>
                  <p>{row.body}</p>
                </details>
              ) : (
                <p>{row.body}</p>
              )}
              <div className="form-actions">
                {row.mine ? (
                  <>
                    {storyId && (
                      <button className="button button-outline button-sm" onClick={() => choose(row)}>
                        Edit review
                      </button>
                    )}
                    <button
                      disabled={busy}
                      className="button button-ghost"
                      onClick={() => action(row.id, "delete")}
                    >
                      Delete
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      disabled={busy}
                      aria-pressed={row.voted}
                      className="button button-outline button-sm"
                      onClick={() => action(row.id, row.voted ? "unvote" : "vote")}
                    >
                      {storyId ? "Helpful" : "Upvote"} · {row.votes}
                    </button>
                    <button
                      className="button button-ghost"
                      disabled={busy || row.reported}
                      onClick={() => action(row.id, "report")}
                    >
                      {row.reported ? "Reported" : "Report"}
                    </button>
                  </>
                )}
              </div>
            </article>
          ))}
          {page > 1 && (
            <button className="button button-outline" onClick={() => go(page - 1)}>
              Previous page
            </button>
          )}
          {more && (
            <button className="button button-outline" onClick={() => go(page + 1)}>
              Next page
            </button>
          )}
        </>
      )}
    </section>
  );
}
