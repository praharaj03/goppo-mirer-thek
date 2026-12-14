"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";

function barsForLatency(ms: number) {
  if (ms <= 150) return 5;
  if (ms <= 300) return 4;
  if (ms <= 500) return 3;
  if (ms <= 1000) return 2;
  return 1;
}

export function NetworkStrength() {
  const [bars, setBars] = useState<number | null>(null);

  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: EventTarget }).connection;
    let timer: number | undefined;
    let active: AbortController | undefined;

    function stop() {
      window.clearTimeout(timer);
      active?.abort();
      active = undefined;
    }

    function offline() {
      stop();
      setBars(0);
    }

    async function check() {
      stop();
      if (document.hidden) return;
      if (!navigator.onLine) return offline();

      const controller = new AbortController();
      active = controller;
      timer = window.setTimeout(() => controller.abort(), 4000);
      const start = performance.now();
      let level = 0;
      try {
        // HEAD bypasses the service worker's GET cache and downloads no body.
        const response = await fetch("/offline.html", {
          method: "HEAD",
          cache: "no-store",
          credentials: "omit",
          redirect: "error",
          signal: controller.signal,
        });
        if (response.ok) level = barsForLatency(performance.now() - start);
      } catch {
        // A timeout or failed request leaves the site unreachable.
      }
      if (active !== controller) return;
      active = undefined;
      window.clearTimeout(timer);
      setBars(level);
      timer = window.setTimeout(check, level ? 10000 : 3000);
    }

    window.addEventListener("offline", offline);
    window.addEventListener("online", check);
    connection?.addEventListener("change", check);
    document.addEventListener("visibilitychange", check);
    void check();
    return () => {
      stop();
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", check);
      connection?.removeEventListener("change", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  const label = bars === null ? "Checking connection" : bars === 0 ? "No connection to GMT" : `Connection to GMT, ${bars} of 5 bars`;
  return (
    <span className="network-strength" role="status" title={label} data-bars={bars}>
      <span className="sr-only">{label}</span>
      {bars === 0 ? <X aria-hidden size={20} strokeWidth={3} /> : [1, 2, 3, 4, 5].map(n => (
        <span key={n} aria-hidden className={n <= (bars ?? 0) ? "lit" : ""} style={{ height: n * 4 }} />
      ))}
    </span>
  );
}
