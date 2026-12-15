"use client";
import { ImageUpload } from "./image-upload";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { BookOpen, Database, RefreshCw, Save, ShieldCheck, Trash2 } from "lucide-react";
import { Overview, Moderation, type OverviewData } from "./admin-overview";
import { allows, roles } from "@/lib/roles";
import { useCatalog } from "./providers";
import { toast } from "sonner";
import { PageHeading } from "./shared";
import { date } from "@/lib/utils";
import type { Story } from "@/lib/types";
import { BrandLoader } from "./ui/brand-loader";
interface AdminData extends OverviewData {
  logs: {
    _id: string;
    status: string;
    startedAt: string;
    videos: number;
    playlists: number;
    message: string;
  }[];
  metadata: Record<string, unknown>[];
  apiCalls: number;
  budget: number;
  settings: { key: string; value: Record<string, unknown> }[];
}
async function request(url: string, method = "GET", body?: unknown) {
  const response = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "The request could not be completed.");
  return data;
}
export function Admin() {
  const { stories, lastSync } = useCatalog(),
    [tab, setTab] = useState("Overview"),
    [data, setData] = useState<AdminData | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function refresh() {
    try {
      setData(await request("/api/admin"));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  async function sync(mode: "full" | "incremental") {
    setBusy(true);
    setError("");
    try {
      const result = await request("/api/admin/sync", "POST", { mode });
      toast.success(`Synchronized ${result.videos} videos and ${result.playlists} playlists.`);
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const resourceTabs = ["Authors", "Artists", "Characters", "Genres", "Series", "Announcements"];
  return (
    <>
      <PageHeading
        eyebrow="THE EDITOR’S DESK"
        title="Care for the collection"
        description="Review sources, publish literary metadata, and keep the official archive fresh."
      />
      <div className="tabs">
        {[
          "Overview",
          ...(allows(data?.role, "edit") ? ["Stories", ...resourceTabs] : []),
          ...(allows(data?.role, "manage") ? ["Homepage", "Settings"] : []),
          ...(allows(data?.role, "roles") ? ["Users"] : []),
          ...(allows(data?.role, "moderate") ? ["Reports", "Moderation"] : []),
        ].map((t) => (
          <button key={t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>
      {error ? (
        <p className="form-error" role="alert" style={{ marginBottom: 20 }}>
          {error}
        </p>
      ) : null}
      {!data ? null : tab === "Overview" ? (
        <>
          <Overview data={data} />
          {allows(data.role, "manage") && (
            <>
              {data.logs[0]?.status === "error" && (
                <p className="form-error" role="alert">
                  Last sync failed · {data.logs[0].message}
                </p>
              )}
              <div className="stats-grid">
                <div className="stat-card">
                  <BookOpen />
                  <span>Catalog records</span>
                  <strong>{stories.length}</strong>
                </div>
                <div className="stat-card">
                  <Database />
                  <span>Reviewed metadata records</span>
                  <strong>{data?.metadata.length || 0}</strong>
                </div>
                <div className="stat-card">
                  <RefreshCw />
                  <span>YouTube calls today</span>
                  <strong>{data?.apiCalls || 0}</strong>
                  <small>Configured budget: {data?.budget || 8000}</small>
                </div>
                <div className="stat-card">
                  <ShieldCheck />
                  <span>Last successful sync</span>
                  <strong style={{ fontSize: 18 }}>{lastSync ? date(lastSync) : "Not yet synced"}</strong>
                </div>
              </div>
              <div className="panel">
                <h2>Bring the archive up to date</h2>
                <p>
                  Full synchronization follows every page of the Videos playlist and refreshes public
                  playlists. Incremental synchronization checks the newest 150 uploads. Both preserve reviewed
                  editorial metadata.
                </p>
                <div className="form-actions">
                  <button className="button button-gold" onClick={() => sync("full")} disabled={busy}>
                    {busy ? (
                      <BrandLoader size="xs" label="Synchronizing stories…" withCaption={false} />
                    ) : (
                      <RefreshCw size={16} />
                    )}
                    {busy ? "Synchronization running…" : "Full archive sync"}
                  </button>
                  <button
                    className="button button-outline"
                    onClick={() => sync("incremental")}
                    disabled={busy}
                  >
                    Refresh recent uploads
                  </button>
                </div>
              </div>
              <div className="panel">
                <h2>Synchronization journal</h2>
                {data?.logs.length ? (
                  <div style={{ overflowX: "auto" }}>
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Started</th>
                          <th>Status</th>
                          <th>Videos</th>
                          <th>Playlists</th>
                          <th>Result</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.logs.map((l) => (
                          <tr key={l._id}>
                            <td>{date(l.startedAt)}</td>
                            <td>
                              <span className={`status-pill ${l.status}`}>{l.status}</span>
                            </td>
                            <td>{l.videos}</td>
                            <td>{l.playlists}</td>
                            <td>{l.message}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p>Sync logs appear after the first synchronization.</p>
                )}
                {data.settings
                  .filter((s) => s.key.startsWith("last") || s.key === "pushDelivery")
                  .map((s) => (
                    <p key={s.key}>
                      {s.key} · {String(s.value)}
                    </p>
                  ))}
              </div>
            </>
          )}
        </>
      ) : tab === "Moderation" ? (
        <Moderation refresh={refresh} />
      ) : tab === "Stories" ? (
        <EditorialEditor metadata={data.metadata} revisions={data.revisions} refresh={refresh} />
      ) : resourceTabs.includes(tab) ? (
        <ResourceEditor kind={tab.toLowerCase()} />
      ) : tab === "Homepage" || tab === "Settings" ? (
        <SiteEditor
          key={tab}
          kind={tab === "Homepage" ? "homepage" : "site"}
          initial={
            data?.settings.find((s) => s.key === (tab === "Homepage" ? "homepage" : "site"))?.value || {}
          }
        />
      ) : tab === "Users" ? (
        <UserAdmin />
      ) : (
        <Reports />
      )}
    </>
  );
}
const editSchema = z.object({
  videoId: z.string().regex(/^[\w-]{11}$/, "Choose a story."),
  title: z.string().max(200),
  titleBn: z.string().max(200),
  author: z.string().max(200),
  artists: z.string().max(1500),
  genres: z.string().max(1000),
  character: z.string().max(150),
  review: z.boolean(),
  work: z.string().max(180),
  seriesOrder: z
    .string()
    .refine((v) => !v || (Number(v) > 0 && Number(v) <= 100000), "Enter a positive order."),
  series: z.string().max(150),
  synopsis: z.string().max(3000),
  source: z.url("Add a valid source URL."),
  published: z.boolean(),
  featured: z.boolean(),
  format: z.enum(["story", "trailer", "compilation", "announcement", "other"]),
});
type EditValues = z.infer<typeof editSchema>;
export function EditorialEditor({
  metadata,
  revisions = [],
  refresh,
}: {
  metadata: Record<string, unknown>[];
  revisions?: OverviewData["revisions"];
  refresh?: () => void;
}) {
  const { stories } = useCatalog(),
    [selected, setSelected] = useState(""),
    [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      videoId: "",
      title: "",
      titleBn: "",
      author: "",
      artists: "",
      genres: "",
      character: "",
      series: "",
      work: "",
      seriesOrder: "",
      review: false,
      synopsis: "",
      source: "",
      published: false,
      featured: false,
      format: "story",
    },
  });
  function choose(id: string, revision?: Record<string, unknown>) {
    setSelected(id);
    const story = stories.find((s) => s.id === id);
    if (!story) return;
    const existing =
      revision ||
      revisions.find((r) => r.videoId === id)?.metadata ||
      metadata.find((m) => m.videoId === id) ||
      {};
    const s = { ...story, ...existing } as Story & { published?: boolean; featured?: boolean };
    reset({
      videoId: id,
      work: s.work || "",
      seriesOrder: String(s.seriesOrder || ""),
      review: false,
      title: s.title,
      titleBn: s.titleBn || "",
      author: s.author,
      artists: s.artists.join(", "),
      genres: s.genres.join(", "),
      character: s.character || "",
      series: s.series || "",
      synopsis: s.synopsis || "",
      source: (existing.source as string) || s.editorialSource || s.source,
      published: Boolean(s.published),
      featured: Boolean(s.featured),
      format: existing.format === "short" ? "story" : s.format,
    });
  }
  async function submit(value: EditValues) {
    setError("");
    try {
      await request("/api/admin/editorial", "PUT", {
        ...value,
        seriesOrder: value.seriesOrder ? Number(value.seriesOrder) : undefined,
        artists: value.artists
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        genres: value.genres
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      });
      refresh?.();
      toast.success(
        value.published
          ? "Editorial metadata published."
          : value.review
            ? "Submitted for review."
            : "Editorial draft saved.",
      );
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <div className="panel">
      <h2>Review a story</h2>
      <details>
        <summary>Recent revisions and review queue</summary>
        {revisions.map((r) => (
          <button
            key={r._id}
            type="button"
            className="playlist-row"
            onClick={() => choose(r.videoId, r.metadata)}
          >
            {r.stage} · {String(r.metadata.title || r.videoId)} · {r.actor} · {date(r.createdAt)}
          </button>
        ))}
      </details>
      <details>
        <summary>Bulk editorial changes</summary>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const rows = JSON.parse(String(new FormData(e.currentTarget).get("rows")));
              if (!Array.isArray(rows)) throw Error("Enter an array.");
              const result = await request("/api/admin/editorial", "PUT", rows);
              refresh?.();
              toast.success(result.saved + " revisions saved.");
            } catch (e) {
              setError((e as Error).message);
            }
          }}
        >
          <label className="form-label">
            JSON array of up to 25 distinct source-verified records. Include videoId, source and published for
            each.
            <textarea className="form-input" name="rows" required />
          </label>
          <button className="button button-outline">Apply batch</button>
        </form>
        {error && <p role="alert">{error}</p>}
      </details>
      <label className="form-label" htmlFor="admin-story">
        Choose a story
      </label>
      <select
        className="form-input"
        id="admin-story"
        value={selected}
        onChange={(e) => choose(e.target.value)}
      >
        <option value="">Choose a story to review</option>
        {stories.map((s) => (
          <option value={s.id} key={s.id}>
            {s.title}
          </option>
        ))}
      </select>
      {selected ? (
        <form onSubmit={handleSubmit(submit)}>
          <input type="hidden" {...register("videoId")} />
          <div className="admin-grid">
            {[
              { key: "title", label: "Display title" },
              { key: "titleBn", label: "Bengali title" },
              { key: "author", label: "Verified author" },
              { key: "artists", label: "Verified artists (comma-separated)" },
              { key: "genres", label: "Curated genre slugs (comma-separated)" },
              { key: "character", label: "Character" },
              { key: "series", label: "Series" },
              { key: "seriesOrder", label: "Verified episode order" },
              { key: "work", label: "Original literary work" },
              { key: "source", label: "Source URL (required)" },
            ].map((f) => (
              <label className="form-label" key={f.key}>
                {f.label}
                <input
                  className="form-input"
                  style={{ marginTop: 6 }}
                  {...register(f.key as keyof EditValues)}
                />
                {errors[f.key as keyof EditValues] ? (
                  <span className="field-error">{errors[f.key as keyof EditValues]?.message}</span>
                ) : null}
              </label>
            ))}
          </div>
          <label className="form-label">
            Spoiler-free synopsis, only from an approved source
            <textarea className="form-input" style={{ marginTop: 6 }} {...register("synopsis")} />
          </label>
          <label className="form-label">
            Editorial content format
            <select className="form-input" {...register("format")}>
              {["story", "trailer", "compilation", "announcement", "other"].map((f) => (
                <option value={f} key={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>
          <label className="switch-row">
            <span>Send unpublished changes for review</span>
            <input type="checkbox" {...register("review")} />
          </label>
          <label className="switch-row">
            <span>Publish reviewed metadata</span>
            <input type="checkbox" {...register("published")} />
          </label>
          <label className="switch-row">
            <span>Feature this story</span>
            <input type="checkbox" {...register("featured")} />
          </label>
          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}
          <div className="form-actions">
            <button className="button button-gold" disabled={isSubmitting} type="submit">
              <Save size={15} />
              {isSubmitting ? "Saving…" : "Save editorial metadata"}
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
interface ResourceRecord {
  slug: string;
  name: string;
  nameBn?: string;
  description?: string;
  image?: string;
  source: string;
  published: boolean;
}
function ResourceEditor({ kind }: { kind: string }) {
  const [items, setItems] = useState<ResourceRecord[]>([]),
    [form, setForm] = useState<ResourceRecord>({
      slug: "",
      name: "",
      description: "",
      source: "",
      published: false,
    }),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function load() {
    try {
      setItems(await request(`/api/admin/resources/${kind}`));
    } catch (e) {
      setError((e as Error).message);
    }
  }
  useEffect(() => {
    setForm({ slug: "", name: "", description: "", source: "", published: false });
    void load();
  }, [kind]);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await request(`/api/admin/resources/${kind}`, "PUT", form);
      await load();
      toast.success("Resource saved.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="two-column">
      <section className="panel">
        <h2>Published and draft {kind}</h2>
        {items.map((r) => (
          <div className="playlist-row" key={r.slug}>
            <button
              style={{ flex: 1, textAlign: "left" }}
              disabled={busy}
              onClick={() =>
                setForm({
                  slug: r.slug,
                  name: r.name,
                  nameBn: r.nameBn || undefined,
                  description: r.description || "",
                  image: r.image || undefined,
                  source: r.source,
                  published: r.published,
                })
              }
            >
              <h3>{r.name}</h3>
              <small className="muted">{r.published ? "Published" : "Draft"}</small>
            </button>
            <button
              className="icon-button"
              onClick={async () => {
                try {
                  await request(`/api/admin/resources/${kind}?slug=${encodeURIComponent(r.slug)}`, "DELETE");
                  await load();
                  toast.success("Resource deleted.");
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
              aria-label={`Delete ${r.name}`}
            >
              <Trash2 size={15} />
            </button>
          </div>
        ))}
        {!items.length ? <p>No resources have been added yet.</p> : null}
      </section>
      <section className="panel">
        <h2>Add or edit a profile</h2>
        <form onSubmit={save}>
          {[
            { key: "slug", label: "Unique slug (lowercase letters, digits, hyphens)" },
            { key: "name", label: "Name" },
            { key: "nameBn", label: "Bengali name" },
            { key: "source", label: "Verified source URL" },
          ].map((f) => (
            <label className="form-label" key={f.key}>
              {f.label}
              <input
                className="form-input"
                required={["slug", "name", "source"].includes(f.key)}
                type={["image", "source"].includes(f.key) ? "url" : "text"}
                value={(form[f.key as keyof ResourceRecord] as string) || ""}
                onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
              />
            </label>
          ))}
          <ImageUpload
            value={form.image}
            onBusy={setBusy}
            onChange={(image) => setForm((current) => ({ ...current, image }))}
          />
          <label className="form-label">
            Verified description or biography
            <textarea
              className="form-input"
              value={form.description || ""}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              maxLength={5000}
            />
          </label>
          <label className="switch-row">
            <span>Publish after source review</span>
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) => setForm({ ...form, published: e.target.checked })}
            />
          </label>
          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}
          <div className="form-actions">
            <button type="submit" className="button button-gold" disabled={busy}>
              {busy ? "Saving…" : "Save resource"}
            </button>
            <button
              type="button"
              className="button button-ghost"
              disabled={busy}
              onClick={() => setForm({ slug: "", name: "", description: "", source: "", published: false })}
            >
              New resource
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
function SiteEditor({ kind, initial }: { kind: "homepage" | "site"; initial: Record<string, unknown> }) {
  const [form, setForm] = useState(initial),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const { stories } = useCatalog();
  return (
    <section className="panel" key={kind}>
      <h2>{kind === "homepage" ? "Set the scene" : "Website settings"}</h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            await request("/api/admin/settings", "PUT", { key: kind, value: form });
            toast.success("Website settings saved. Reload to see published changes.");
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {kind === "homepage" ? (
          <>
            <label className="form-label">
              Featured story
              <select
                className="form-input"
                value={String(form.featuredVideoId || "")}
                onChange={(e) => setForm({ ...form, featuredVideoId: e.target.value })}
              >
                <option value="">Select a story</option>
                {stories.map((s) => (
                  <option value={s.id} key={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="form-label">
              Homepage announcement
              <input
                className="form-input"
                value={String(form.announcement || "")}
                onChange={(e) => setForm({ ...form, announcement: e.target.value })}
                maxLength={500}
              />
            </label>
          </>
        ) : (
          <>
            <label className="form-label">
              Website title
              <input
                className="form-input"
                value={String(form.title || "Goppo Mir-er Thek")}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                maxLength={150}
              />
            </label>
            <label className="form-label">
              Tagline
              <input
                className="form-input"
                value={String(form.tagline || "কিছু ভয়, কিছু রহস্য, কিছু হাসি, কিছু প্রেম — গপ্পো মীরের ঠেক।")}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                maxLength={300}
              />
            </label>
            <label className="form-label">
              Synchronization interval (hours)
              <input
                className="form-input"
                type="number"
                min={1}
                max={168}
                value={Number(form.syncIntervalHours || 24)}
                onChange={(e) => setForm({ ...form, syncIntervalHours: Number(e.target.value) })}
              />
            </label>
          </>
        )}
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="form-actions">
          <button className="button button-gold" disabled={busy} type="submit">
            <Save size={15} />
            {busy ? "Saving…" : "Save settings"}
          </button>
        </div>
      </form>
    </section>
  );
}
function UserAdmin() {
  const [users, setUsers] = useState<{ id: string; name: string; email: string; role: string }[]>([]),
    [error, setError] = useState("");
  useEffect(() => {
    request("/api/admin/users")
      .then((r) => setUsers(r.users))
      .catch((e) => setError(e.message));
  }, []);
  return (
    <section className="panel">
      <h2>Members and roles</h2>
      <p>
        Administrator changes update Clerk public metadata and take effect on the next server authorization
        check. Initial administrator IDs configured in the server environment remain explicitly authorized.
      </p>
      {error ? <p className="form-error">{error}</p> : null}
      <div style={{ overflowX: "auto" }}>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.name || u.id}</td>
                <td>{u.email}</td>
                <td>
                  <select
                    className="filter-select"
                    aria-label={`Role for ${u.name || u.id}`}
                    value={u.role}
                    onChange={async (e) => {
                      const role = e.target.value;
                      try {
                        await request("/api/admin/users", "PATCH", { userId: u.id, role });
                        setUsers(users.map((item) => (item.id === u.id ? { ...item, role } : item)));
                        toast.success("User role updated.");
                      } catch (e) {
                        setError((e as Error).message);
                      }
                    }}
                  >
                    <option value="member">Member</option>
                    {roles.map((role) => (
                      <option key={role} value={role}>
                        {role.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
function Reports() {
  const [items, setItems] = useState<
      {
        _id: string;
        name: string;
        email: string;
        kind: string;
        message: string;
        status: string;
        createdAt: string;
      }[]
    >([]),
    [error, setError] = useState("");
  useEffect(() => {
    request("/api/admin/reports")
      .then(setItems)
      .catch((e) => setError(e.message));
  }, []);
  return (
    <section className="panel">
      <h2>Corrections and messages</h2>
      {error ? <p className="form-error">{error}</p> : null}
      {items.length ? (
        items.map((r) => (
          <div className="comment" key={r._id}>
            <strong>
              {r.kind} · {r.name}
            </strong>
            <small>{date(r.createdAt)}</small>
            <p>{r.message}</p>
            <p>{r.email}</p>
            <select
              value={r.status}
              className="filter-select"
              aria-label={`Status for message from ${r.name}`}
              onChange={async (e) => {
                const status = e.target.value;
                try {
                  await request("/api/admin/reports", "PATCH", { id: r._id, status });
                  setItems(items.map((item) => (item._id === r._id ? { ...item, status } : item)));
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
            >
              <option value="open">Open</option>
              <option value="reviewed">Reviewed</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>
        ))
      ) : (
        <p>No messages yet.</p>
      )}
    </section>
  );
}
