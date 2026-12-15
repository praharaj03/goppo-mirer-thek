import { beforeEach,describe,it,expect,vi } from "vitest";
const mocks=vi.hoisted(()=>({storyBulk:vi.fn(),storyMany:vi.fn(),storyDelete:vi.fn(),playlistUpdate:vi.fn(),playlistDelete:vi.fn(),settingsUpdate:vi.fn(),settingsLock:vi.fn(),logUpdate:vi.fn(),logCreate:vi.fn(),quota:vi.fn()}));
vi.mock("../src/lib/db",()=>({connectDB:vi.fn()}));
vi.mock("../src/lib/models",()=>({StoryModel:{bulkWrite:mocks.storyBulk,updateMany:mocks.storyMany,deleteMany:mocks.storyDelete},PlaylistModel:{updateOne:mocks.playlistUpdate,deleteMany:mocks.playlistDelete},SettingsModel:{findOneAndUpdate:mocks.settingsLock,updateOne:mocks.settingsUpdate,create:vi.fn()},SyncLogModel:{create:mocks.logCreate},RateLimitModel:{findOneAndUpdate:mocks.quota}}));
vi.mock("../src/lib/security",()=>({HttpError:class HttpError extends Error{constructor(public status:number,message:string){super(message);}}}));
import { refreshReleases,syncYouTube,youtube } from "../src/lib/youtube";
import { CHANNEL_ID } from "../src/lib/editorial";
function video(n:number){return {id:`video${String(n).padStart(6,"0")}`,snippet:{channelId:CHANNEL_ID,title:`Story ${n} By Author | #GoppoMirerThek EP ${n}`,description:"Official description",publishedAt:"2026-01-01T00:00:00Z",thumbnails:{high:{url:"https://i.ytimg.com/vi/test/hqdefault.jpg"}}},contentDetails:{duration:n===2?"PT40S":"PT1H2M"},statistics:n===1?{}:{viewCount:"123",likeCount:"5",commentCount:"2"},status:{embeddable:n!==1,privacyStatus:"public"}};}
beforeEach(()=>{vi.stubEnv("YOUTUBE_API_KEY","test-key-not-a-real-secret");mocks.settingsLock.mockResolvedValue({});mocks.quota.mockResolvedValue({count:1});mocks.logCreate.mockResolvedValue({updateOne:mocks.logUpdate});});
describe("full archive synchronization",()=>{
 it("follows all upload pages, batches videos, preserves playlist ordering and unavailable metrics",async()=>{
  const calls:URL[]=[];vi.stubGlobal("fetch",vi.fn(async(input:URL)=>{const u=new URL(String(input));calls.push(u);let result:unknown={items:[]};const resource=u.pathname.split("/").at(-1);if(resource==="channels")result={items:[{id:CHANNEL_ID,snippet:{title:"Mir Afsar Ali",description:"Creator description",thumbnails:{}},contentDetails:{relatedPlaylists:{uploads:"uploads-id"}},statistics:{subscriberCount:"2090000",viewCount:"430388353",videoCount:"1805"}}]};if(resource==="playlistItems"&&u.searchParams.get("playlistId")==="UULF"+CHANNEL_ID.slice(2)){const second=u.searchParams.get("pageToken")==="page-2";result={items:(second?[51]:Array.from({length:50},(_,i)=>i+1)).map(n=>({contentDetails:{videoId:video(n).id}})),...(second?{}:{nextPageToken:"page-2"})};}if(resource==="videos")result={items:(u.searchParams.get("id")||"").split(",").map(id=>video(Number(id.slice(5))))};if(resource==="playlists")result={items:[{id:"official-list",snippet:{title:"Official shelf",description:"Ordered",thumbnails:{}},contentDetails:{itemCount:2}}]};if(resource==="playlistItems"&&u.searchParams.get("playlistId")==="official-list")result={items:[{contentDetails:{videoId:video(2).id}},{contentDetails:{videoId:video(80).id}},{contentDetails:{videoId:video(1).id}}]};return {ok:true,json:async()=>result};}));
  const result=await syncYouTube("full");expect(result.videos).toBe(51);expect(result.playlists).toBe(1);expect(calls.filter(u=>u.pathname.endsWith("/videos")).map(u=>(u.searchParams.get("id")||"").split(",").length)).toEqual([50,1]);expect(calls.find(u=>u.pathname.endsWith("/channels"))?.searchParams.get("id")).toBe(CHANNEL_ID);expect(mocks.storyBulk.mock.calls.map(([batch])=>batch.length)).toEqual([50,1]);
  const first=mocks.storyBulk.mock.calls[0][0][0].updateOne.update.$set.youtube;expect(first).not.toHaveProperty("thumbnail");expect(mocks.playlistUpdate.mock.calls[0][1].data).not.toHaveProperty("thumbnail");expect(first).not.toHaveProperty("isShort");expect(mocks.storyBulk.mock.calls[0][0][1].updateOne.filter.id).toBe(video(2).id);expect(first.views).toBeNull();expect(first.likes).toBeNull();expect(first.embeddable).toBe(false);expect(mocks.playlistUpdate.mock.calls[0][1].data.videoIds).toEqual([video(2).id,video(1).id]);expect(mocks.storyMany).toHaveBeenCalledWith({id:{$nin:expect.any(Array)}},{$set:{available:false},$unset:{youtube:""}});expect(mocks.storyDelete).toHaveBeenCalled();expect(mocks.logUpdate).toHaveBeenCalledWith(expect.objectContaining({status:"success",videos:51}));
 });
 it("stops before a network call when the local quota is exhausted",async()=>{mocks.quota.mockResolvedValue({count:8001});const f=vi.fn();vi.stubGlobal("fetch",f);await expect(youtube("videos",{id:"test"})).rejects.toThrow("budget");expect(f).not.toHaveBeenCalled();});
 it("fails explicitly without a key",async()=>{vi.stubEnv("YOUTUBE_API_KEY","");await expect(syncYouTube()).rejects.toThrow("YOUTUBE_API_KEY");});
 it("turns YouTube quota errors into an actionable service response",async()=>{vi.stubGlobal("fetch",vi.fn(async()=>({ok:false,status:403})));await expect(youtube("videos",{id:"test"})).rejects.toThrow("remaining quota");});
 it("rejects a handle resolving to another channel before changing the archive",async()=>{vi.stubGlobal("fetch",vi.fn(async()=>({ok:true,json:async()=>({items:[{id:"different-channel"}]})})));await expect(syncYouTube()).rejects.toThrow("approved Mir Afsar Ali channel");expect(mocks.storyBulk).not.toHaveBeenCalled();expect(mocks.storyMany).not.toHaveBeenCalled();});
});

it("refreshes only regular videos once across concurrent release checks",async()=>{
  vi.stubEnv("MONGODB_URI","test");
  const fetchPage=vi.fn(async(input:URL)=>{
    const url=new URL(input);
    const premiere=video(1);
    const items=url.pathname.endsWith("/videos")
      ?[{...premiere,snippet:{...premiere.snippet,liveBroadcastContent:"upcoming"},liveStreamingDetails:{scheduledStartTime:"2026-12-15T12:00:00Z"}},
        video(3), {...video(4),snippet:{...video(4).snippet,liveBroadcastContent:"live"}},
        {...video(5),liveStreamingDetails:{actualStartTime:"2026-12-01T12:00:00Z"}},
        {...video(6),status:{privacyStatus:"private"}}]
      :[1,3,4,5,6].map(n=>({contentDetails:{videoId:video(n).id}}));
    return {ok:true,json:async()=>({items})};
  });
  vi.stubGlobal("fetch",fetchPage);
  mocks.settingsLock.mockResolvedValueOnce({}).mockResolvedValueOnce(null);
  mocks.settingsUpdate.mockResolvedValueOnce({upsertedCount:0});
  await Promise.all([refreshReleases(),refreshReleases()]);
  expect(fetchPage).toHaveBeenCalledTimes(2);
  expect(fetchPage.mock.calls[0][0].searchParams.get("playlistId")).toBe("UULF"+CHANNEL_ID.slice(2));
  expect(mocks.storyBulk).toHaveBeenCalledTimes(1);
  expect(mocks.storyBulk.mock.calls[0][0].map((op:{updateOne:{filter:{id:string}}})=>op.updateOne.filter.id)).toEqual([video(3).id,video(5).id]);
  const details=fetchPage.mock.calls.find(([url])=>url.pathname.endsWith("/videos"));
  expect(details?.[0].searchParams.get("id")?.split(",")).not.toContain(video(2).id);
});

it("incremental reconciliation skips older playlists and leaves the full sync clock alone",async()=>{
 const calls:string[]=[];
 vi.stubGlobal("fetch",vi.fn(async(url:URL)=>{
 const path=url.pathname.split("/").at(-1)!;calls.push(path);
 const items=path==="channels"?[{id:CHANNEL_ID,snippet:{title:"Channel",description:""},statistics:{}}]:path==="playlistItems"?[1,2].map(n=>({contentDetails:{videoId:video(n).id}})):[video(1)];
 return Response.json({items});
 }));
 await syncYouTube("incremental");
 expect(calls).toEqual(["channels","playlistItems","videos"]);
 expect(mocks.playlistDelete).not.toHaveBeenCalled();
 expect(mocks.storyMany).toHaveBeenCalledWith({id:{$in:[video(2).id]}},expect.any(Object));
 const keys=mocks.settingsUpdate.mock.calls.map(([query])=>query.key);
 expect(keys).toContain("lastIncrementalSync");expect(keys).not.toContain("lastFullSync");
});
