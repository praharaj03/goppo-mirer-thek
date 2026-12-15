import { it, expect, vi } from "vitest";
const m = vi.hoisted(() => ({
  remove: vi.fn(),
  device: vi.fn(),
  pull: vi.fn(),
  find: vi.fn(),
  update: vi.fn(),
  admin: vi.fn(),
  audit: vi.fn(),
  owner: vi.fn(),
  library: vi.fn(),
  hidden: vi.fn(),
}));
vi.mock("../src/lib/community-models", () => ({
  ShelfRestriction:{exists:m.hidden},Contribution: {
    deleteMany: m.remove,
    updateMany: m.pull,
    findById: m.find,
    updateOne: m.update,
    exists: m.hidden,
  },
}));
vi.mock("../src/lib/push", () => ({ Device: { deleteMany: m.device } }));
vi.mock("../src/lib/models", () => ({
  UserPlaylistModel: { findOne: m.owner },
  LibraryModel: { findOne: m.library },
}));
vi.mock("../src/lib/security", () => ({
  checkOrigin: vi.fn(),
  requireUser: async () => "user_member",
  requireAdmin: m.admin,
  rateLimit: vi.fn(),
  HttpError: class extends Error {
    constructor(
      public status: number,
      message: string,
    ) {
      super(message);
    }
  },
  apiError: (e: { status: number }) => Response.json({}, { status: e.status || 500 }),
}));
vi.mock("../src/lib/audit", () => ({ audited: m.audit }));
import { DELETE } from "../src/app/api/privacy/route";
import { PATCH } from "../src/app/api/admin/community/route";
import { publicPlaylist } from "../src/lib/playlists";
it("deletes only the signed-in member's activity and device registrations", async () => {
  const r = await DELETE(new Request("https://gmt.example/api/privacy", { method: "DELETE" }));
  expect(r.status).toBe(200);
  expect(m.remove).toHaveBeenCalledWith({ userId: "user_member" });
  expect(m.device).toHaveBeenCalledWith({ userId: "user_member" });
  expect(m.pull).toHaveBeenCalledWith(
    { $or: [{ votes: "user_member" }, { reports: "user_member" }] },
    { $pull: { votes: "user_member", reports: "user_member" } },
  );
});
it("rejects moderation of a version edited since review", async () => {
  m.admin.mockResolvedValue("moderator");
  m.audit.mockImplementation((...args) => args.at(-1)());
  m.find.mockResolvedValue({ kind: "review", status: "pending" });
  m.update.mockResolvedValue({ matchedCount: 0 });
  const id = "b".repeat(24),
    version = new Date().toISOString();
  const r = await PATCH(
    new Request("https://gmt.example/api/admin/community", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, version, status: "published" }),
    }),
  );
  expect(m.admin).toHaveBeenCalledWith("moderate");
  expect(m.update).toHaveBeenCalledWith({ _id: id, updatedAt: new Date(version) }, expect.any(Object));
  expect(r.status).toBe(409);
});
it("never uses a stale public projection after privacy or moderation changes", async () => {
  const query = (data: unknown) => ({ select: () => ({ lean: async () => data }) });
  const id = crypto.randomUUID();
  m.owner.mockReturnValue(query({ userId: "member", visibility: "public" }));
  m.library.mockReturnValue(query({ data: { playlists: [{ id, visibility: "private" }] } }));
  expect(await publicPlaylist(id)).toBeNull();
  m.hidden.mockResolvedValue(true);
  m.library.mockReturnValue(query({ data: { playlists: [{ id, visibility: "public" }] } }));
  expect(await publicPlaylist(id)).toBeNull();
});
