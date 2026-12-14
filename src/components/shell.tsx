"use client";
import type { Release } from "@/lib/releases";
import { BrowserAlerts, useReleaseAlerts } from "./release-alerts";
import { artwork } from "@/lib/images";
import Link, { NavigationLoader } from "@/components/ui/navigation-link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import {
  UserRound,
  House,
  Grid2X2,
  ChevronLeft,
  ChevronDown,
  BookOpen,
  Compass,
  Headphones,
  Library,
  Heart,
  Clock3,
  ListMusic,
  Users,
  Mic2,
  ScanFace,
  Sparkles,
  Flame,
  ChartNoAxesCombined,
  Shuffle,
  Settings,
  Info,
  Search,
  Bell,
  Moon,
  Sun,
  Menu,
  Youtube,
  ChevronRight,
  CalendarDays,
  Bookmark,
} from "lucide-react";
import Image from "next/image";
import { AccountMenu } from "./account";
import { useLibrary } from "@/lib/store";
import { useCatalog } from "./providers";
import { useSuggestions } from "./browse";
import { Modal } from "./ui/dialog";
import { Player } from "./player";
import { NetworkStrength } from "./network-strength";
const discover = [
  { href: "/", label: "Home", icon: House },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/genres", label: "Genres", icon: Grid2X2 },
  { href: "/playlists", label: "Playlists", icon: ListMusic },
  { href: "/library", label: "Your Library", icon: Library },
];
const personal = [
  { href: "/library/favorites", label: "Favorites", icon: Heart },
  { href: "/library/history", label: "History", icon: Clock3 },
  { href: "/library/watch-later", label: "Watch later", icon: Bookmark },
  { href: "/library/playlists", label: "My playlists", icon: ListMusic },
];
const browse = [
  { href: "/stories", label: "All stories", icon: BookOpen },
  { href: "/authors", label: "Authors", icon: Users },
  { href: "/characters", label: "Characters", icon: ScanFace },
  { href: "/artists", label: "Voice artists", icon: Mic2 },
];
const collections = [
  {href:"/midnight",label:"Midnight",icon:Moon},
  {href:"/wrapped",label:"GMT Wrapped",icon:Headphones},
  {href:"/universe",label:"Literary Universe",icon:Compass},
  { href: "/latest", label: "Most recent", icon: Sparkles },
  { href: "/trending", label: "Most popular", icon: Flame },
  { href: "/calendar", label: "Release calendar", icon: CalendarDays },
  { href: "/statistics", label: "Statistics", icon: ChartNoAxesCombined },
  { href: "/surprise", label: "Surprise me", icon: Shuffle },
];
export function Brand() {
  return (
    <Link className="brand" href="/" aria-label="Goppo Mir-er Thek home" lang="bn">
      <Image className="brand-portrait" src={artwork("/images/mir-loader-portrait.jpg")} width={42} height={42} alt="" />
      <span className="brand-bengali">গপ্পো মীরের ঠেক</span>
    </Link>
  );
}
export function Shell({ children, authEnabled }: { children: ReactNode; authEnabled: boolean }) {
  const router = useRouter(),
    path = usePathname(),
    [menu, setMenu] = useState(false),
    [notice, setNotice] = useState(false),
    [theme, setTheme] = useState("dark");
  const library = useLibrary((s) => s.data),
    patch = useLibrary((s) => s.patch),
    catalog = useCatalog();
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme || "dark");
    const hour=new Date().getHours();
    try{if(location.pathname==="/"&&(hour>=22||hour<5)&&localStorage.getItem("gmt-night")==="yes")router.replace("/midnight")}catch{}
  }, []);
  useEffect(() => setMenu(false), [path]);
  useEffect(()=>{
    if(!menu)return;
    const previous=document.activeElement;
    const sidebar=document.querySelector<HTMLElement>(".sidebar");
    sidebar?.querySelector<HTMLElement>("a")?.focus();
    const escape=(e:KeyboardEvent)=>{
      if(e.key==="Escape")setMenu(false);
      if(e.key==="Tab"&&sidebar){
        const links=[...sidebar.querySelectorAll<HTMLElement>("a,summary")].filter(el=>el.getClientRects().length);
        if(document.activeElement===links[e.shiftKey?0:links.length-1]){
          e.preventDefault();links[e.shiftKey?links.length-1:0]?.focus();
        }
      }
    };
    window.addEventListener("keydown",escape);
    return ()=>{window.removeEventListener("keydown",escape);if(previous instanceof HTMLElement)previous.focus({preventScroll:true})};
  },[menu]);
  const toggleTheme = () => {
    const value = theme === "dark" ? "light" : "dark";
    setTheme(value);
    document.documentElement.dataset.theme = value;
    localStorage.setItem("gmt-theme", value);
  };
  const [events,setEvents]=useState<Release[]>([]);
  useEffect(()=>{
    if(!library.notifications||!library.lastSeen)return;
    const controller=new AbortController();
    fetch("/api/releases?since="+encodeURIComponent(library.lastSeen),{signal:controller.signal})
      .then(r=>r.json()).then(r=>setEvents(r.events||[])).catch(()=>{});
    return ()=>controller.abort();
  },[library.notifications,library.lastSeen,catalog.releaseVersion]);
  const notifications=library.notifications?events.filter(e=>e.time>Date.parse(library.lastSeen||"")):[];
  useReleaseAlerts(notifications);
  const nav = (items: typeof discover) =>
    items.map((item) => {
      const Icon = item.icon;
      const active = path === item.href;
      return (
        <Link
          key={item.href}
          href={item.href}
          className={`nav-link ${active ? "active" : ""}`}
          aria-current={active ? "page" : undefined}
        >
          <Icon size={20} />
          <span>{item.label}</span>
          {item.href === "/latest" ? <span className="nav-new">NEW</span> : null}
          {item.href === "/library/favorites" && library.favorites.length ? (
            <span className="nav-count">{library.favorites.length}</span>
          ) : null}
        </Link>
      );
    });
  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      {menu && (
        <button className="mobile-shade" onClick={() => setMenu(false)} aria-label="Close navigation" />
      )}
      <aside id="navigation-sidebar" className={`sidebar ${menu ? "is-open" : ""}`}>
        <Brand />
        <div
          className="sidebar-scroll"
          onClick={(e) => {
            if ((e.target as Element).closest("a")) setMenu(false);
          }}
        >
          <nav aria-label="Discover">
            {nav(discover)}
            <div className="nav-separator" />
            <div className="nav-label">Personal</div>
            {nav(personal)}
            <div className="nav-separator" />
            <div className="nav-label">Browse</div>
            {nav(browse)}
            <details open={collections.some((item) => item.href === path)}>
              <summary className="nav-link">
                <ChevronDown size={19} />
                More
              </summary>
              {nav(collections)}
            </details>
          </nav>
        </div>
        <div className="sidebar-footer">
          <Link href="/settings">
            <Settings size={18} />
            Settings
          </Link>
          <Link href="/about" aria-label="About GMT">
            <Info size={18} />
          </Link>
        </div>
      </aside>
      <div className="app-main">
        <header className="topbar">
          <div className="topbar-leading">
            <button
              className="icon-button mobile-menu"
              onClick={() => setMenu(!menu)}
              aria-expanded={menu} aria-controls="navigation-sidebar" aria-label="Open navigation"
            >
              <Menu size={23} />
            </button>
            <button className="icon-button history-button" aria-label="Go back" onClick={() => router.back()}>
              <ChevronLeft size={21} />
            </button>
            <button
              className="icon-button history-button"
              aria-label="Go forward"
              onClick={() => router.forward()}
            >
              <ChevronRight size={21} />
            </button>
          </div>
          <GlobalSearch />
          <div className="header-actions">
            <NetworkStrength />
            <button
              className="icon-button"
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              onClick={toggleTheme}
            >
              {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button
              className="icon-button notification-button"
              aria-label="Notifications"
              onClick={() => setNotice(true)}
            >
              <Bell size={20} />
              {notifications.length ? <span /> : null}
            </button>
            <div className="header-divider" />
            {authEnabled ? <AccountMenu /> : <GuestProfile />}
          </div>
        </header>
        <Player />
        <main tabIndex={-1} id="main-content" className="page-content">
          {children}
          <Footer />
        </main>
      </div>
      <nav className="mobile-bottom" aria-label="Mobile navigation">
        {discover
          .filter((item) => item.href !== "/genres")
          .map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={path === href ? "active" : ""}>
              <Icon size={21} />
              <span>{label}</span>
            </Link>
          ))}
      </nav>
      <Modal
        open={notice}
        onOpenChange={(open) => {
          setNotice(open);
          if (!open && library.notifications) patch({ lastSeen: new Date().toISOString() });
        }}
        title="GMT updates"
        description="New videos and announcements."
      >
        <div className="notification-settings">
          <label className="switch-row">
            <span>GMT release notifications</span>
            <input
              type="checkbox"
              checked={library.notifications}
              onChange={(e) => patch({ notifications: e.target.checked, lastSeen: new Date().toISOString() })}
            />
          </label>
          <BrowserAlerts />
        </div>
        {notifications.length ? (
          <div className="notification-list">
            {notifications.map((s) => (
              <Link href={s.href} onClick={() => { setNotice(false); patch({lastSeen:new Date().toISOString()}); }} key={s.key}>
                <Sparkles size={18} />
                <div>
                  <strong>{s.title}</strong>
                  <span>{s.label}</span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-small">
            <Bell size={30} />
            <h3>You’re all caught up</h3>
            <p>Your next great story is waiting in Explore.</p>
          </div>
        )}
      </Modal>
    </>
  );
}
function GuestProfile() {
  return (
    <Link className="guest-avatar" href="/profile" aria-label="Your profile">
      <UserRound size={19} />
    </Link>
  );
}
function GlobalSearch() {
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1050px)");
    const sync = () => setCompact(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const [isSearching, startSearch] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState(""),
    [open, setOpen] = useState(false),
    [recent, setRecent] = useState<string[]>([]);
  const router = useRouter(), suggestions=useSuggestions(q);
  useEffect(() => {
    try {
      setRecent(JSON.parse(localStorage.getItem("gmt-searches") || "[]"));
    } catch {}
  }, []);
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  const results = suggestions?.stories||[];
  const search = (value: string) => {
    if (!value.trim()) return;
    const next = [value, ...recent.filter((r) => r !== value)].slice(0, 5);
    localStorage.setItem("gmt-searches", JSON.stringify(next));
    setRecent(next);
    setOpen(false);
    startSearch(() =>
      router.push(`/search?q=${encodeURIComponent(value)}`),
    );
  };
  return (
    <div
      className="global-search"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      {isSearching ? <NavigationLoader /> : null}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          search(q);
        }}
        role="search"
      >
        <Search size={20} />
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => setOpen(true)}
          placeholder={compact ? "Search stories" : "Search stories, authors, characters..."}
          aria-label="Search stories, authors, characters"
          autoComplete="off"
        />
        <kbd>Ctrl K</kbd>
      </form>
      {open && (q || recent.length) ? (
        <div className="search-suggestions">
          {q ? (
            <>
              <span className="eyebrow">STORIES</span>
              {results.map((s) => (
                <Link onClick={() => setOpen(false)} key={s.id} href={`/story/${s.slug}`}>
                  <BookOpen size={17} />
                  <span>
                    {s.title}
                    <small>{s.author}</small>
                  </span>
                </Link>
              ))}
              <button onClick={() => search(q)}>
                <Search size={16} />
                Search all for “{q}”<ChevronRight size={16} />
              </button>
            </>
          ) : (
            <>
              <span className="eyebrow">RECENT SEARCHES</span>
              {recent.map((r) => (
                <button
                  onClick={() => {
                    setQ(r);
                    search(r);
                  }}
                  key={r}
                >
                  <Clock3 size={16} />
                  {r}
                </button>
              ))}
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
function Footer() {
  return (
    <footer className="site-footer">
      <div>
        <Headphones size={18} />
        <span>Your Bengali storytelling universe.</span>
      </div>
      <nav aria-label="Footer">
        <Link href="/about">About</Link>
        <Link href="/contact">Contact</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
        <a
          href="https://www.youtube.com/@realmir"
          target="_blank"
          rel="noreferrer"
          aria-label="Mir Afsar Ali on YouTube"
        >
          <Youtube size={18} />
        </a>
      </nav>
      <p>Stories belong to their original creators. An independent, fan-made discovery library.</p>
    </footer>
  );
}
