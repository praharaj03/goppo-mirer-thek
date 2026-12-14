"use client";
import { useEffect, useRef, useState } from "react";
import { CloudRain } from "lucide-react";
import { createRain } from "@/lib/rain";
import { useNotice } from "@/lib/store";
import WakeSlider from "./ui/WakeSlider";

export function RainControl({ playing, onOpen }: { playing: boolean; onOpen: () => void }) {
  const [enabled, setEnabled] = useState(false);
  const [volume, setVolume] = useState(30);
  const rain = useRef<ReturnType<typeof createRain> | null>(null);

  function stop() {
    rain.current?.close();
    rain.current = null;
  }
  function unavailable() {
    stop();
    setEnabled(false);
    useNotice.getState().show("Rain sound is unavailable in this browser.");
  }
  function toggle() {
    if (enabled) {
      stop();
      setEnabled(false);
      return;
    }
    try {
      rain.current = createRain();
      setEnabled(true);
    } catch {
      unavailable();
    }
  }
  useEffect(() => () => stop(), []);
  useEffect(() => {
    const sound = rain.current;
    sound?.update(playing, volume)?.catch(() => {
      if (sound === rain.current) unavailable();
    });
  }, [playing, enabled, volume]);

  return (
    <>
      <button
        type="button"
        className="icon-button rain-button"
        data-enabled={enabled}
        popoverTarget="rain-settings"
        aria-label="Rain sound settings"
        title={enabled ? "Rain sound on" : "Rain sound"}
        onClick={onOpen}
      >
        <CloudRain size={19} aria-hidden />
      </button>
      <div popover="auto" id="rain-settings" className="rain-panel" role="group" aria-label="Rain settings">
        <button type="button" role="switch" aria-label="Rain sound" aria-checked={enabled} onClick={toggle}>
          Rain sound <span aria-hidden />
        </button>
        <div className="rain-level">
          Volume <span>{volume}%</span>
        </div>
        <WakeSlider
          value={volume}
          onChange={setVolume}
          disabled={!enabled}
          ariaLabel="Rain volume"
          height={36}
          restHeight={11}
          gap={2}
          bars={24}
          fillColor="var(--gold)"
          trackColor="color-mix(in srgb, var(--muted) 35%, transparent)"
          crestColor="#ffdc77"
          formatValue={(value: number) => value + "%"}
        />
        {!playing && <small>Plays with your story</small>}
      </div>
    </>
  );
}
