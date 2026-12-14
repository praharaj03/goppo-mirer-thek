import {useRef,useEffect} from "react";
import {useLibrary} from "@/lib/store";
export function usePreferences(speed:number,volume:number | null){
  const preferences = useRef({ speed, volume });
  useEffect(() => {
    preferences.current = { speed, volume };
  }, [speed, volume]);

 return preferences;
}
export function savePosition(id:string,position:number,duration:number){
 if(Number.isFinite(position)&&Number.isFinite(duration)&&duration>0)
 useLibrary.getState().progress({id,position,duration,updatedAt:new Date().toISOString(),completed:position/duration>0.95});
}
