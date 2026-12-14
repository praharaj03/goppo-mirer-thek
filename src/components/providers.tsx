"use client";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { MotionConfig } from "framer-motion";
import { CheckCircle2, X } from "lucide-react";
import type { Catalog } from "@/lib/types";
import { SignInDialog } from "./auth-form";
import { useMember, emptyLibrary, useLibrary, useNotice } from "@/lib/store";
import { chooseCloudLibrary } from "@/lib/library-sync";
const CatalogContext = createContext<Catalog | null>(null);
export function useCatalog() {
  const catalog = useContext(CatalogContext);
  if (!catalog) throw new Error("Catalog provider is missing");
  return catalog;
}
export function Providers({
  catalog,
  authEnabled,
  children,
}: {
  catalog: Catalog;
  authEnabled: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  // A keyboard convenience only. Authorization always runs on the server.
  useEffect(() => {
    function shortcuts(event: KeyboardEvent) {
      const key = event.key.toLowerCase();
      if (key === "f12" || (((event.ctrlKey && event.shiftKey) || (event.metaKey && event.altKey))
          && ["i", "j", "c"].includes(key))) event.preventDefault();
    }
    window.addEventListener("keydown", shortcuts, true);
    return () => window.removeEventListener("keydown", shortcuts, true);
  }, []);
  useEffect(() => {
    let stopped = false,
      checking = false;
    const check = async () => {
      if (checking || (document.hidden && !useLibrary.getState().data.notifications)) return;
      checking = true;
      try {
        const response = await fetch("/api/releases", { cache: "no-store" });
        if (!response.ok) return;
        const next = await response.json();
        if (!stopped && next.version && next.version !== catalog.releaseVersion) router.refresh();
      } catch {
        /* Retry after reconnecting. */
      } finally {
        checking = false;
      }
    };
    const timer = setInterval(check, 120000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("online", check);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("online", check);
    };
  }, [catalog.releaseVersion, router]);
  const message = useNotice((s) => s.message),
    dismiss = useNotice((s) => s.dismiss);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(dismiss, 5000);
    return () => clearTimeout(timer);
  }, [message, dismiss]);
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return (
    <CatalogContext.Provider value={catalog}>
      <MotionConfig reducedMotion="user">
        {authEnabled ? <LibrarySync /> : null}
        {children}
        {message ? (
          <div className="toast" role="status">
            <CheckCircle2 size={19} />
            <span>{message}</span>
            <button onClick={dismiss} className="icon-button" aria-label="Dismiss notification">
              <X size={17} />
            </button>
          </div>
        ) : null}
      </MotionConfig>
    </CatalogContext.Provider>
  );
}
function LibrarySync() {
  const { userId, isLoaded } = useAuth();
  const prompt = useMember((s) => s.prompt);
  useEffect(() => {
    const account = isLoaded && userId;
    const library = useLibrary.getState();
    if (isLoaded && library.cloudOwner && library.cloudOwner !== userId) library.clear();
    useMember.setState((state) => ({
      configured: true,
      signedIn: Boolean(account),
      prompt: !account && state.prompt,
    }));
  }, [userId, isLoaded]);
  const [loaded, setLoaded] = useState<string | null>(null);
  const last = useRef("");
  const revision = useRef(0);
  const owner = useLibrary((s) => s.cloudOwner);
  const data = useLibrary((s) => s.data),
    ready = useLibrary((s) => s.ready);
  useEffect(() => {
    if (!isLoaded || !ready) return;
    if (!userId) {
      setLoaded(null);
      return;
    }
    let active = true;
    fetch("/api/library", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((result) => {
        if (!active) return;
        const next = chooseCloudLibrary(
          useLibrary.getState(),
          userId,
          result.data,
          result.revision,
          emptyLibrary,
        );
        revision.current = result.revision;
        useLibrary.getState().replace(next, result.revision, userId);
        last.current = JSON.stringify(result.data || {});
        setLoaded(userId);
      })
      .catch(() => {
        if (!active) return;
        const local = useLibrary.getState();
        if (!local.cloudOwner) local.replace(local.data, local.revision, userId);
        useNotice.getState().show("Cloud sync is unavailable. Your library is saved on this device.");
      });
    return () => {
      active = false;
    };
  }, [userId, isLoaded, ready]);
  useEffect(() => {
    if (!userId || loaded !== userId || !isLoaded) return;
    // After deletion the next edit starts a new library at revision zero.
    if (!owner && useMember.getState().signedIn) {
      last.current = JSON.stringify(emptyLibrary);
      revision.current = 0;
      useLibrary.getState().replace(data, 0, userId);
      return;
    }
    if (owner !== userId) return;
    const serialized = JSON.stringify(data);
    if (serialized === last.current) return;
    const timer = setTimeout(async () => {
      if (useLibrary.getState().cloudOwner !== userId) return;
      try {
        const response = await fetch("/api/library", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data, revision: revision.current }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error);
        if (useLibrary.getState().cloudOwner !== userId) return;
        revision.current = result.revision;
        useLibrary.getState().setRevision(result.revision);
        last.current = serialized;
      } catch (error) {
        useNotice
          .getState()
          .show(
            error instanceof Error ? error.message : "Sync failed. Your changes are saved on this device.",
          );
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, [data, userId, loaded, owner, isLoaded]);
  return <SignInDialog visible={prompt} onVisibleChange={(open) => useMember.setState({ prompt: open })} />;
}
