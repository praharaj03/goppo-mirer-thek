import {vi,it,expect} from "vitest";
import {timerState,seriesProgress,summarize} from "@/lib/listening";
import {normalizeStory} from "@/lib/editorial";
import {audioMeter,stopAtEnd,useSleep} from "@/components/player/night";
import {emptyLibrary,useLibrary,useMember} from "@/lib/store";
const a=normalizeStory("zCbrDypevJI","Aranyak",{seriesOrder:2});
const b=normalizeStory("abcdefghijk","Test",{series:"Aranyak",seriesOrder:1});
it("stops only when the deadline or episode boundary arrives",()=>{
 expect(timerState(18000,12000,false)).toEqual({stop:false,gain:.5});
 expect(timerState(100,101,false).stop).toBe(true);
 expect(timerState(null,1000,true).stop).toBe(false);
 expect(timerState("episode",0,false).stop).toBe(false);
 useSleep.setState({until:"episode"});
 expect(stopAtEnd()).toBe(true);expect(stopAtEnd()).toBe(false);
});
it("does not assign other stories and uses explicit series order",()=>{
 const result=seriesProgress([a,b,normalizeStory("uxHB-fEZqFg","Test")],"Aranyak",[b.id]);
 expect(result.entries).toEqual([b,a]);expect(result.percent).toBe(50);expect(result.next).toBe(a);
});
it("counts measured intervals within the selected month only",()=>{
 const data=["2026-12-01","2026-12-02","2026-11-30"].map((date,i)=>({date:date+"T16:00:00.000Z",session:"s"+i,id:a.id,seconds:30,started:true,finished:i===1}));
 expect(summarize(data,[a],"2026-12")).toMatchObject({seconds:60,longest:30,finished:1,started:1,streak:2});
 expect(summarize(data,[a],"2026").seconds).toBe(90);
});
it("opt-out and deletion leave no recorded session",()=>{
 useMember.setState({signedIn:true});
 useLibrary.getState().replace({...emptyLibrary,consent:true,wrapped:false});
 const meter=audioMeter(a.id);meter.sample(1,true);meter.sample(500,true);meter.flush(true);
 expect(useLibrary.getState().data.sessions).toBeUndefined();
 useLibrary.getState().clear();expect(useLibrary.getState().data).toEqual(emptyLibrary);
 useMember.setState({signedIn:false});
});

it("measures elapsed listening without counting seeks",()=>{
 vi.useFakeTimers();vi.setSystemTime(new Date("2026-12-15T00:00:00Z"));
 try{
  useMember.setState({signedIn:true});
  useLibrary.getState().replace({...emptyLibrary,consent:true,wrapped:true});
  const meter=audioMeter(a.id);
  for(const pos of [1,2,600,601,602]){
   meter.sample(pos,true);vi.advanceTimersByTime(1000);
  }
  meter.flush(true);
  expect(useLibrary.getState().data.sessions?.[0]).toMatchObject({seconds:3,finished:true});
 }finally{vi.useRealTimers();useLibrary.getState().clear();useMember.setState({signedIn:false})}
});
