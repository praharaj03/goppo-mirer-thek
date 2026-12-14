import type {RefObject} from "react";
import {SkipBack,SkipForward,RotateCcw,RotateCw,Pause,Play,Volume2} from "lucide-react";
import {duration} from "@/lib/utils";
import type {MediaPlayer} from "./youtube";
import WakeSlider from "../ui/WakeSlider";

export function Transport({play,queue,index,elapsed,length,seek,current,ready,error,playing,startOrPause}:{
 play:(id:string,queue:string[])=>void;queue:string[];index:number;elapsed:number;length:number;seek:(n:number)=>void;
 current:string|null;ready:boolean;error:string;playing:boolean;startOrPause:()=>void;
}){return (
        <div className="transport">
          <div className="player-controls">
            <button
              className="icon-button"
              onClick={() => play(queue[index - 1], queue)}
              disabled={index <= 0}
              aria-label="Previous story"
            >
              <SkipBack size={19} fill="currentColor" />
            </button>
            <button
              className="icon-button jump"
              onClick={() => seek(elapsed - 15)}
              aria-label="Back 15 seconds"
            >
              <RotateCcw size={22} />
              <span>15</span>
            </button>
            <button
              className="player-play"
              onClick={startOrPause}
              disabled={!!current && !ready && !error}
              aria-label={current && playing ? "Pause" : "Play"}
            >
              {current && playing ? (
                <Pause size={19} fill="currentColor" />
              ) : (
                <Play size={19} fill="currentColor" />
              )}
            </button>
            <button
              className="icon-button jump"
              onClick={() => seek(elapsed + 15)}
              aria-label="Forward 15 seconds"
            >
              <RotateCw size={22} />
              <span>15</span>
            </button>
            <button
              className="icon-button"
              onClick={() => play(queue[index + 1], queue)}
              disabled={index < 0 || index >= queue.length - 1}
              aria-label="Next story"
            >
              <SkipForward size={19} fill="currentColor" />
            </button>
          </div>
          <div className="timeline">
            <span>{duration(elapsed, true)}</span>
            <input
              className="seek"
              style={{ backgroundSize: `${(100 * elapsed) / Math.max(length, 1)}% 100%` }}
              type="range"
              min="0"
              max={Math.max(length, 1)}
              value={elapsed}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Seek story"
            />
            <span>{duration(length, true)}</span>
          </div>
        </div>

)}
export function VolumeControl({volume,hardwareVolume,volumeOpen,setVolumeOpen,setQueueOpen,setVolume,ready,player}:{
 volume:number;hardwareVolume:boolean;volumeOpen:boolean;setVolumeOpen:(v:boolean)=>void;setQueueOpen:(v:boolean)=>void;
 setVolume:(v:number)=>void;ready:boolean;player:RefObject<MediaPlayer|null>;
}){return <>
          <Volume2 size={19} className="volume-icon" />
          <button
            className="icon-button volume-toggle"
            aria-label={hardwareVolume ? "Device volume" : "Adjust volume"}
            aria-expanded={volumeOpen}
            onClick={() => {
              setVolumeOpen(!volumeOpen);
              setQueueOpen(false);
            }}
          >
            <Volume2 size={18} />
          </button>
          <div className={volumeOpen ? "volume-control open" : "volume-control"}>
            {hardwareVolume ? (
              <span className="hardware-hint">Use your device’s volume buttons.</span>
            ) : (
              <WakeSlider
                value={volume}
                ariaLabel="Volume"
                height={36}
                restHeight={11}
                gap={2}
                bars={24}
                fillColor="var(--gold)"
                trackColor="color-mix(in srgb, var(--muted) 35%, transparent)"
                crestColor="#ffdc77"
                formatValue={(value: number) => value + "%"}
                onChange={(value: number) => {
                  setVolume(value);
                  if (ready) player.current?.setVolume(value);
                }}
              />
            )}
          </div>

</>}
