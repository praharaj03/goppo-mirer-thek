import mongoose, { Schema } from "mongoose";
const text = { type: String, required: true };
const contributions = new Schema(
  {
    key: { ...text, unique: true },
    userId: { ...text, index: true },
    kind: { ...text, enum: ["review", "request", "playlist"] },
    storyId: String,
    title: String,
    author: String,
    genre: String,
    body: { ...text, maxlength: 2000 },
    rating: { type: Number, min: 1, max: 5 },
    spoiler: Boolean,
    status: { type: String, enum: ["pending", "published", "hidden", "closed"], default: "pending" },
    votes: [String],
    reports: [String],
  },
  { timestamps: true },
);
contributions.index({ kind: 1, status: 1, storyId: 1, createdAt: -1 });
contributions.index({ status: 1, updatedAt: -1 });
export const Contribution = mongoose.models.Contribution || mongoose.model("Contribution", contributions);
const audits = new Schema(
  {
    actor: text,
    operation: text,
    target: text,
    result: { type: String, enum: ["started", "success", "failure"] },
    before: Schema.Types.Mixed,
    after: Schema.Types.Mixed,
  },
  { timestamps: true },
);
audits.index({ createdAt: -1 });
export const Audit = mongoose.models.AdminAudit || mongoose.model("AdminAudit", audits);
export const Revision =
  mongoose.models.EditorialRevision ||
  mongoose.model(
    "EditorialRevision",
    new Schema(
      {
        videoId: text,
        actor: text,
        stage: { type: String, enum: ["draft", "review", "published"] },
        metadata: Schema.Types.Mixed,
      },
      { timestamps: true },
    ).index({ videoId: 1, createdAt: -1 }),
  );

export const ShelfRestriction =
  mongoose.models.ShelfRestriction ||
  mongoose.model(
    "ShelfRestriction",
    new Schema({ id: { type: String, required: true, unique: true }, hidden: Boolean }, { timestamps: true }),
  );
