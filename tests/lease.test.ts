import {vi,it,expect} from "vitest";
const db=vi.hoisted(()=>({findOneAndUpdate:vi.fn(),updateOne:vi.fn()}));
vi.mock("../src/lib/models",()=>({SettingsModel:db}));
import {acquireLease,dueMode} from "../src/lib/lease";
it("guards renewals and release with the same unique owner",async()=>{
 db.findOneAndUpdate.mockResolvedValue({});
 const lock=await acquireLease();
 const owner=db.findOneAndUpdate.mock.calls[0][1].$set["value.owner"];
 db.updateOne.mockResolvedValue({matchedCount:0});
 await expect(lock!.check()).rejects.toMatchObject({status:409});
 await lock!.release();
 for(const [filter] of db.updateOne.mock.calls)expect(filter["value.owner"]).toBe(owner);
 db.findOneAndUpdate.mockRejectedValueOnce({code:11000});
 expect(await acquireLease()).toBeNull();
});
it("schedules a full run without a recent full timestamp",()=>{
 expect(dueMode(undefined,24)).toBe("full");
 expect(dueMode(new Date(0).toISOString(),24,86400000)).toBe("full");
 expect(dueMode(new Date(0).toISOString(),24,60000)).toBe("incremental");
});

it("does not skip a daily job because yesterday's run finished after midnight",()=>{
 const last="2026-12-14T00:08:00Z", next=Date.parse("2026-12-15T00:00:00Z");
 expect(dueMode(last,24,next)).toBe("full");
 expect(dueMode(last,48,next)).toBe("incremental");
 expect(dueMode("invalid",24,next)).toBe("full");
});
