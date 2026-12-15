import mongoose from "mongoose";
import { Audit, Revision, Contribution, ShelfRestriction } from "../src/lib/community-models";
import { Device } from "../src/lib/push";
import { loadEnvConfig } from "@next/env";
import { connectDB } from "../src/lib/db";
import { LibraryModel, UserPlaylistModel, StoryModel, PlaylistModel, SettingsModel } from "../src/lib/models";
import { librarySchema } from "../src/lib/validation";

// Report by default. Only fill missing reservations. Never overwrite a playlist or user document.
loadEnvConfig(process.cwd());
const apply = process.argv.includes("--apply");
mongoose.set("autoIndex", false);
mongoose.set("autoCreate", false);
const db = await connectDB();
try {
  const report = { apply, libraries: 0, invalid: 0, missing: 0, conflicts: 0, expired: 0 };
  for (const model of [
    LibraryModel,
    UserPlaylistModel,
    StoryModel,
    PlaylistModel,
    SettingsModel,
    Audit,
    Revision,
    Contribution,
    Device,
    ShelfRestriction,
  ]) {
    if (apply) await model.createIndexes();
  }
  for await (const doc of LibraryModel.find().select("userId data").lean().cursor()) {
    report.libraries++;
    const data = librarySchema.safeParse(doc.data);
    if (!data.success) {
      report.invalid++;
      continue;
    }
    for (const p of data.data.playlists) {
      const reservation = await UserPlaylistModel.findOne({ id: p.id }).select("userId").lean();
      if (reservation) {
        if (reservation.userId !== doc.userId) report.conflicts++;
        continue;
      }
      report.missing++;
      if (apply)
        await UserPlaylistModel.updateOne(
          { id: p.id },
          { $setOnInsert: { ...p, userId: doc.userId } },
          { upsert: true },
        );
    }
  }
  const cutoff = new Date(Date.now() - 29 * 86400000);
  for (const model of [StoryModel, PlaylistModel]) {
    report.expired += await model.countDocuments({ fetchedAt: { $lte: cutoff } });
    if (apply)
      await model.updateMany(
        { expiresAt: { $exists: false }, fetchedAt: { $gt: cutoff } },
        [{ $set: { expiresAt: { $add: ["$fetchedAt", 29 * 86400000] } } }],
        { updatePipeline: true, timestamps: false },
      );
  }
  console.log(report);
} finally {
  await db.disconnect();
}
