"use client";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { MotionConfig } from "motion/react";
import { toast, Toaster } from "sonner";
import type { Catalog } from "@/lib/types";
import {Modal} from "./ui/dialog";
import { SignInDialog } from "./auth-form";
import { useMember, emptyLibrary, useLibrary } from "@/lib/store";
import {registerPage} from "./player/queue";
import { chooseCloudLibrary } from "@/lib/library-sync";
const toastOffset = { bottom: "calc(var(--dock-space) + var(--mobile-nav) + 16px)" };
const CatalogContext = createContext<Catalog | null>(null);
export function useCatalog() {
  const catalog = useContext(CatalogContext);
  if (!catalog) throw new Error("Catalog provider is missing");
  return catalog;
}
export function PageCatalog({catalog,children}:{catalog:Catalog;children:ReactNode}){
  useEffect(()=>registerPage(catalog.stories),[catalog.stories]);
  return <CatalogContext.Provider value={catalog}>{children}</CatalogContext.Provider>;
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
  useEffect(() => {
    const network=()=>navigator.onLine?toast.dismiss("offline"):toast("Offline · Reconnect to browse or sync.",{id:"offline",duration:Infinity});
    network();
    window.addEventListener("online",network);window.addEventListener("offline",network);
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js",{updateViaCache:"none"}).catch(() => {});
    return ()=>{window.removeEventListener("online",network);window.removeEventListener("offline",network)};
  }, []);
  return (
    <CatalogContext.Provider value={catalog}>
      <MotionConfig reducedMotion="user">
        {authEnabled ? <LibrarySync /> : <SignInUnavailable/>}
        {children}
        <Toaster
          position="bottom-right"
          offset={toastOffset}
          mobileOffset={toastOffset}
          duration={5000}
          closeButton
          toastOptions={{ closeButtonAriaLabel: "Dismiss notification" }}
        />
      </MotionConfig>
    </CatalogContext.Provider>
  );
}
function SignInUnavailable(){
  const prompt=useMember(s=>s.prompt);
  return <Modal open={prompt} onOpenChange={open=>useMember.setState({prompt:open})} title="GMT account" description="Sign-in is unavailable right now. You can keep browsing and playing stories as a guest."><button className="button button-outline" onClick={()=>useMember.setState({prompt:false})}>Keep browsing</button></Modal>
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
  const writes = useRef(Promise.resolve());
  const generation = useRef(0);
  const owner = useLibrary((s) => s.cloudOwner);
  const data = useLibrary((s) => s.data),
    ready = useLibrary((s) => s.ready);
  useEffect(() => {
    if (!isLoaded || !ready) return;
    if (!userId) {
      setLoaded(null);
      return;
    }
    generation.current++;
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
        last.current = JSON.stringify(result.data || emptyLibrary);
        setLoaded(userId);
      })
      .catch(() => {
        if (!active) return;
        const local = useLibrary.getState();
        if (!local.cloudOwner) local.replace(local.data, local.revision, userId);
        toast.warning("Cloud sync is unavailable. Your library is saved on this device.");
      });
    return () => {
      active = false;
    };
  }, [userId, isLoaded, ready]);
  useEffect(() => {
    if (!userId || loaded !== userId || !isLoaded) return;
    // After deletion the next edit starts a new library at revision zero.
    if (!owner && useMember.getState().signedIn) {
      generation.current++;
      last.current = JSON.stringify(emptyLibrary);
      revision.current = 0;
      useLibrary.getState().replace(data, 0, userId);
      return;
    }
    if (owner !== userId) return;
    const serialized = JSON.stringify(data);
    if (serialized === last.current) return;
    const epoch = generation.current;
    const timer = setTimeout(() => {
      writes.current = writes.current.then(async () => {
      if (epoch!==generation.current || useLibrary.getState().cloudOwner !== userId || useLibrary.getState().data!==data) return;
      try {
        const response = await fetch("/api/library", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data, revision: revision.current }),
        });
        const result = await response.json();
        if (!response.ok) {
          if(response.status===409){
            setLoaded(null);
            generation.current++;
            toast.error(result.error+" Export your local changes before reloading.",{duration:Infinity,action:{label:"Reload cloud copy",onClick:()=>window.location.reload()}});
            return;
          }
          throw new Error(result.error);
        }
        if (epoch!==generation.current || useLibrary.getState().cloudOwner !== userId) return;
        revision.current = result.revision;
        useLibrary.getState().setRevision(result.revision);
        last.current = serialized;
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Sync failed. Your changes are saved on this device.",
        );
      }
      });
    }, 1200);
    return () => clearTimeout(timer);
  }, [data, userId, loaded, owner, isLoaded]);
  return <SignInDialog visible={prompt} onVisibleChange={(open) => useMember.setState({ prompt: open })} />;
}
