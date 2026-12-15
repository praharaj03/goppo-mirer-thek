import { vi, it, expect, afterEach } from "vitest";
const m = vi.hoisted(() => ({ send: vi.fn(), library: vi.fn(), status: vi.fn() }));
vi.mock("web-push", () => ({ sendNotification: m.send }));
vi.mock("../src/lib/models", () => ({
  LibraryModel: { findOne: m.library },
  SettingsModel: { updateOne: m.status },
}));
import { Device, deliver } from "../src/lib/push";
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});
it("requires a current opt-in, claims once and removes an expired registration", async () => {
  vi.stubEnv("VAPID_PRIVATE_KEY", "mock");
  vi.stubEnv("NEXT_PUBLIC_VAPID_PUBLIC_KEY", "mock");
  vi.stubEnv("VAPID_SUBJECT", "mailto:operator@example.test");
  const row = {
    _id: "device",
    userId: "member",
    since: new Date(1),
    subscription: {
      endpoint: "https://web.push.apple.com/test",
      keys: { auth: "a".repeat(22), p256dh: "b".repeat(87) },
    },
  };
  vi.spyOn(Device, "find").mockReturnValue({ lean: () => ({ cursor: () => [row] }) } as never);
  const claim = vi.spyOn(Device, "findOneAndUpdate").mockResolvedValueOnce(row).mockResolvedValue(null);
  const cleanup = vi.spyOn(Device, "deleteOne").mockResolvedValue({ deletedCount: 1, acknowledged: true });
  m.library
    .mockReturnValueOnce({ select: () => ({ lean: async () => null }) })
    .mockReturnValue({
      select: () => ({
        lean: async () => ({ data: { notifications: true, lastSeen: new Date(1).toISOString() } }),
      }),
    });
  m.send.mockRejectedValue({ statusCode: 410 });
  const events = [{ key: "video:1", time: 2, title: "New", label: "Story", href: "/story/test" }];
  await deliver(events);
  expect(claim).not.toHaveBeenCalled();
  await deliver(events);
  await deliver(events);
  expect(m.send).toHaveBeenCalledTimes(1);
  expect(cleanup).toHaveBeenCalledWith({ _id: "device", userId: "member" });
});
