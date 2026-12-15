"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useLibrary } from "@/lib/store";
import { artwork } from "@/lib/images";
import { PushToggle } from "./push-toggle";
import { defaults, type Release } from "@/lib/releases";

const optIn = "gmt-browser-alerts";
const delivered = "gmt-delivered-releases";

function browserAlertsEnabled() {
  try {
    return (
      "Notification" in window &&
      Notification.permission === "granted" &&
      localStorage.getItem(optIn) === "yes"
    );
  } catch {
    return false;
  }
}

export function useReleaseAlerts(events: Release[]) {
  useEffect(() => {
    if (!events.length) return;
    try {
      const previous: string[] = JSON.parse(localStorage.getItem(delivered) || "[]");
      const fresh = events.filter((event) => !previous.includes(event.key));
      if (!fresh.length) return;
      const latest = fresh[0];
      const message =
        fresh.length > 1 ? fresh.length + " new GMT updates" : latest.label + " · " + latest.title;
      localStorage.setItem(
        delivered,
        JSON.stringify([...fresh.map((e) => e.key), ...previous].slice(0, Math.max(500, events.length))),
      );
      toast.info(message);
      if (browserAlertsEnabled() && "serviceWorker" in navigator) {
        void navigator.serviceWorker.ready
          .then(async (registration) =>
            (await registration.pushManager?.getSubscription())
              ? undefined
              : registration.showNotification("Goppo Mir-er Thek", {
                  body: message,
                  tag: "gmt-release",
                  icon: artwork("/icon-192.png"),
                  data: { href: latest.href },
                }),
          )
          .catch(() => {});
      }
    } catch {
      /* The in-app bell is still available without device storage. */
    }
  }, [events]);
}

export function BrowserAlerts() {
  const active = useLibrary((state) => state.data.notifications);
  const [available, setAvailable] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    setAvailable("Notification" in window && "serviceWorker" in navigator && window.isSecureContext);
    setEnabled(browserAlertsEnabled());
  }, []);
  const preferences = useLibrary((s) => s.data.alerts) || defaults;
  const patch = useLibrary((s) => s.patch);
  if (!active) return available ? <PushToggle active={false} /> : null;
  return (
    <>
      {(["stories", "followedOnly", "announcements", "live", "shorts"] as const).map((k) => (
        <label className="switch-row" key={k}>
          {
            {
              stories: "New stories",
              followedOnly: "Only stories from followed authors, artists or series",
              announcements: "Announcements",
              live: "Live and upcoming broadcasts when available",
              shorts: "Shorts when available",
            }[k]
          }
          <input
            type="checkbox"
            checked={preferences[k]}
            onChange={(e) => patch({ alerts: { ...preferences, [k]: e.target.checked } })}
          />
        </label>
      ))}
      {available && (
        <>
          <PushToggle />
          <label className="switch-row">
            <span>
              Browser alerts
              <small>On this device while the site is open. Background tabs may be delayed.</small>
            </span>
            <input
              type="checkbox"
              checked={enabled}
              onChange={async (event) => {
                const next = event.target.checked;
                setError("");
                try {
                  if (next && (await Notification.requestPermission()) !== "granted") {
                    setError(
                      "Allow notifications in your browser settings to receive alerts. Your bell still works.",
                    );
                    return;
                  }
                  localStorage.setItem(optIn, next ? "yes" : "no");
                  setEnabled(next);
                } catch {
                  setError("This browser could not save the alert setting.");
                }
              }}
            />
          </label>
        </>
      )}
      {error && <p role="status">{error}</p>}
    </>
  );
}
