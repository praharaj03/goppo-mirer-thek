import { randomUUID } from "node:crypto";
import { SettingsModel } from "./models";
import { HttpError } from "./errors";

export async function acquireLease(releases = false) {
  const owner = randomUUID(), key = "syncLock", now = Date.now();
  const expired = { $or: [{ "value.expiresAt": { $lte: now } }, { "value.expiresAt": { $exists: false } }] };
  const update = { $set: { "value.owner": owner, "value.expiresAt": now + 120000 } };
  const match = releases ? { $and: [expired, { $or: [
    { "value.checkAfter": { $lte: now } }, { "value.checkAfter": { $exists: false } }
  ] }] } : expired;
  try {
    const lock = await SettingsModel.findOneAndUpdate({key,...match},update,{upsert:true,returnDocument:"after"});
    if (!lock) return null;
  } catch (e) {
    if ((e as {code?:number}).code===11000) return null;
    throw e;
  }
  const owned = { key, "value.owner":owner };
  const renew = async () => {
    const result = await SettingsModel.updateOne({...owned,"value.expiresAt":{$gt:Date.now()}},
      {$set:{"value.expiresAt":Date.now()+120000}});
    if (result?.matchedCount===0) throw new HttpError(409,"Synchronization lease expired.");
  };
  let lost=false;
  const heartbeat=setInterval(()=>void renew().catch(()=>{lost=true}),40000);
  return {
    async check() {
      if (lost) throw new HttpError(409,"Synchronization interrupted.");
      await renew();
    },
    async release() {
      clearInterval(heartbeat);
      await SettingsModel.updateOne(owned,{$unset:{"value.owner":""},$set:{"value.expiresAt":0,
        ...(releases?{"value.checkAfter":Date.now()+300000}:{})}});
    }
  };
}
export function dueMode(lastFullSync: string | undefined, hours: number, now = Date.now()) {
  return lastFullSync && now-Date.parse(lastFullSync)<hours*3600000 ? "incremental" : "full";
}
