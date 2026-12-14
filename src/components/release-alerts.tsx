"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useLibrary } from "@/lib/store";
import { artwork } from "@/lib/images";
import type { Release } from "@/lib/releases";

const optIn = "gmt-browser-alerts";
const delivered = "gmt-delivered-releases";

function browserAlertsEnabled() {
  try {
    return "Notification" in window && Notification.permission === "granted" && localStorage.getItem(optIn) === "yes";
  } catch { return false; }
}

export function useReleaseAlerts(events: Release[]) {
  useEffect(() => {
    if (!events.length) return;
    try {
      const previous: string[] = JSON.parse(localStorage.getItem(delivered) || "[]");
      const fresh = events.filter(event => !previous.includes(event.key));
      if (!fresh.length) return;
      const latest = fresh[0];
      const message = fresh.length > 1 ? fresh.length + " new GMT updates" : latest.label + " · " + latest.title;
      localStorage.setItem(delivered, JSON.stringify([...fresh.map(e => e.key), ...previous].slice(0, Math.max(500, events.length))));
      toast.info(message);
      if (browserAlertsEnabled() && "serviceWorker" in navigator) {
        void navigator.serviceWorker.ready.then(registration => registration.showNotification("Goppo Mir-er Thek", {
          body: message, tag: "gmt-release", icon: artwork("/icon-192.png"),
          data: { href: latest.href },
        })).catch(() => {});
      }
    } catch { /* The in-app bell is still available without device storage. */ }
  }, [events]);
}

export function BrowserAlerts() {
  const active = useLibrary(state => state.data.notifications);
  const [available, setAvailable] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    setAvailable("Notification" in window && "serviceWorker" in navigator && window.isSecureContext);
    setEnabled(browserAlertsEnabled());
  }, []);
  if (!available || !active) return null;
  return (
    <>
      <label className="switch-row">
        <span>Browser alerts<small>On this device while the site is open. Background tabs may be delayed.</small></span>
        <input type="checkbox" checked={enabled} onChange={async event => {
          const next = event.target.checked;
          setError("");
          try {
            if (next && await Notification.requestPermission() !== "granted") {
              setError("Allow notifications in your browser settings to receive alerts. Your bell still works.");
              return;
            }
            localStorage.setItem(optIn, next ? "yes" : "no");
            setEnabled(next);
          } catch { setError("This browser could not save the alert setting."); }
        }} />
      </label>
      {error && <p role="status">{error}</p>}
    </>
  );
}
