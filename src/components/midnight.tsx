"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useLibrary, useMember, usePlayer } from "@/lib/store";
import { useSleep } from "./player/night";
import { useCatalog } from "./providers";
import { artwork } from "@/lib/images";
import { StoryCard } from "./story-card";
import { PageHeading } from "./shared";
import styles from "./midnight.module.css";
export function Midnight() {
  const { stories } = useCatalog(),
    play = usePlayer((s) => s.play),
    current = usePlayer((s) => s.current);
  const signed = useMember((s) => s.signedIn),
    data = useLibrary((s) => s.data),
    until = useSleep((s) => s.until);
  const previous = signed && data.consent && data.history.find((h) => !h.completed);
  const [ready, setReady] = useState(false);
  const [auto, setAuto] = useState(false),
    [minutes, setMinutes] = useState(30),
    [full, setFull] = useState(false);
  useEffect(() => {
    setReady(true);
    try {
      setAuto(localStorage.getItem("gmt-night") === "yes");
    } catch {
      /* Storage is disabled */
    }
    const sync = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  return (
    <>
      <section
        className={styles.night}
        style={{
          backgroundImage:
            "linear-gradient(90deg,#080808f5,#080808aa),url(" + artwork("/images/midnight-mansion.png") + ")",
        }}
      >
        <PageHeading eyebrow="MIDNIGHT MODE" title="নিশুতি রাতের গল্প" />
        <div className="form-actions">
          {previous && (
            <button
              className="button button-gold"
              onClick={() => play(previous.id, [previous.id], previous.position)}
            >
              Resume last story
            </button>
          )}
          <button
            className="button button-outline"
            onClick={async () => {
              try {
                if (document.fullscreenElement) await document.exitFullscreen();
                else await document.documentElement.requestFullscreen();
              } catch {
                toast.info("Full screen is unavailable on this device.");
              }
            }}
          >
            {full ? "Exit full screen" : "Full screen"}
          </button>
          {current && (
            <button
              className="button button-outline"
              onClick={() => document.getElementById("rain-settings")?.togglePopover()}
            >
              Rain and volume
            </button>
          )}
        </div>
        <div className="form-actions">
          <select
            disabled={!ready}
            aria-label="Sleep timer"
            className="filter-select"
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
          >
            {[15, 30, 45, 60, 90, 0].map((n) => (
              <option key={n} value={n}>
                {n ? n + " minutes" : "End of episode"}
              </option>
            ))}
          </select>
          <button
            disabled={!ready}
            className="button button-gold"
            onClick={() => useSleep.setState({ until: minutes ? Date.now() + minutes * 60000 : "episode" })}
          >
            {until ? "Restart timer" : "Set timer"}
          </button>
          {until && (
            <button className="button button-ghost" onClick={() => useSleep.setState({ until: null })}>
              Cancel timer
            </button>
          )}
        </div>
        <p role="status">
          {until === "episode"
            ? "Stops at the end of the episode"
            : until
              ? "Stops at " + new Date(until).toLocaleTimeString()
              : "Choose a story below. Adjust rain independently in the player."}
        </p>
        <label className="switch-row">
          Open Midnight on evening visits to Home (10 pm – 5 am)
          <input
            type="checkbox"
            checked={auto}
            onChange={(e) => {
              setAuto(e.target.checked);
              localStorage.setItem("gmt-night", e.target.checked ? "yes" : "no");
            }}
          />
        </label>
      </section>
      <div className="story-grid">
        {stories.map((s) => (
          <StoryCard key={s.id} story={s} queue={stories.map((v) => v.id)} />
        ))}
      </div>
      {!stories.length && <p>There are no verified mystery or horror picks yet.</p>}
    </>
  );
}
