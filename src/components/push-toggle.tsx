"use client";
import { useEffect, useState } from "react";
import { useMember } from "@/lib/store";
import { toast } from "sonner";
const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
export function PushToggle({ active = true }: { active?: boolean }) {
  const signedIn = useMember((s) => s.signedIn);
  const [device, set] = useState<PushSubscription | null>(null),
    [busy, mark] = useState(false),
    [ready, enable] = useState(false);
  useEffect(() => {
    if (!key || !signedIn || !("PushManager" in window) || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.ready
      .then((r) => r.pushManager.getSubscription())
      .then(async (sub) => {
        if (sub) {
          const r = await fetch("/api/push?check=1", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(sub),
          });
          if (!r.ok) return;
          if (!(await r.json()).registered) {
            await sub.unsubscribe();
            sub = null;
          }
        }
        set(sub);
        enable(true);
      })
      .catch(() => {});
  }, [signedIn]);
  if (!ready || !signedIn || !key || (!active && !device)) return null;
  async function toggle() {
    mark(true);
    try {
      if (!device && (await Notification.requestPermission()) !== "granted") throw Error();
      const sub =
        device ||
        (await (
          await navigator.serviceWorker.ready
        ).pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }));
      const result = await fetch("/api/push", {
        method: device ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub),
      }).catch(() => null);
      if (!result?.ok) {
        if (!device) await sub.unsubscribe();
        throw Error();
      }
      if (device) await sub.unsubscribe();
      set(device ? null : sub);
    } catch {
      toast.error("Check notification permission and try again.");
    } finally {
      mark(false);
    }
  }
  return (
    <label className="switch-row">
      <span>
        Background notifications
        <small>
          Register this device for 90 days. Delivery requires release alerts and a scheduled sync.
        </small>
      </span>
      <input disabled={busy} type="checkbox" checked={!!device} onChange={toggle} />
    </label>
  );
}
