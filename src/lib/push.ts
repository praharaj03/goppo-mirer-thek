import mongoose, { Schema } from "mongoose";
import { sendNotification } from "web-push";
import { LibraryModel, SettingsModel } from "./models";
import { matchingReleases, type Release } from "./releases";
import { subscription } from "./push-schema";
export const Device =
  mongoose.models.PushDevice ||
  mongoose.model(
    "PushDevice",
    new Schema(
      {
        userId: { type: String, required: true, index: true },
        hash: { type: String, required: true, unique: true },
        subscription: Schema.Types.Mixed,
        expiresAt: { type: Date, expires: 0 },
        since: Date,
        lastKey: String,
      },
      { timestamps: true },
    ),
  );
export function vapid() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    privateKey = process.env.VAPID_PRIVATE_KEY,
    subject = process.env.VAPID_SUBJECT;
  return publicKey && privateKey && subject ? { publicKey, privateKey, subject } : null;
}
export async function deliver(events: Release[]) {
  const config = vapid();
  if (!config) return;
  const vapidDetails = config;
  let sent = 0,
    failed = 0,
    expired = 0;
  async function send(row: {
    _id: unknown;
    userId: string;
    subscription: unknown;
    since: Date;
    lastKey?: string;
  }) {
    const owner = await LibraryModel.findOne({ userId: row.userId, "data.notifications": true })
      .select(
        "data.alerts data.notifications data.savedArtists data.savedAuthors data.followedSeries data.lastSeen",
      )
      .lean();
    if (!owner) return;
    const event = matchingReleases(events, owner.data).find((e) => e.time > row.since.getTime());
    if (!event || event.key === row.lastKey) return;
    const target = subscription.safeParse(row.subscription);
    if (!target.success) return;
    const claim = await Device.findOneAndUpdate(
      { _id: row._id, userId: row.userId, since: row.since, lastKey: { $ne: event.key } },
      { $set: { since: new Date(event.time), lastKey: event.key } },
    );
    if (!claim) return;
    try {
      await sendNotification(
        target.data,
        JSON.stringify({ title: event.title.slice(0, 180), href: event.href }),
        { vapidDetails, TTL: 21600, timeout: 5000 },
      );
      sent++;
    } catch (e) {
      if ([404, 410].includes((e as { statusCode: number }).statusCode)) {
        await Device.deleteOne({ _id: row._id, userId: row.userId });
        expired++;
      } else failed++;
    }
  }
  let batch: Promise<void>[] = [];
  for await (const row of Device.find({ expiresAt: { $gt: new Date() } })
    .lean()
    .cursor()) {
    batch.push(
      send(row).catch(() => {
        failed++;
      }),
    );
    if (batch.length === 8) {
      await Promise.allSettled(batch);
      batch = [];
    }
  }
  await Promise.allSettled(batch);
  await SettingsModel.updateOne(
    { key: "pushDelivery" },
    {
      value:
        new Date().toISOString() +
        " · " +
        sent +
        " accepted · " +
        failed +
        " failed · " +
        expired +
        " expired",
    },
    { upsert: true },
  );
}
