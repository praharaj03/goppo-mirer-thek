import mongoose, { Schema } from "mongoose";
const model = (name: string, schema: Schema) => mongoose.models[name] || mongoose.model(name, schema);
const timestamps = { timestamps: true };
export const StoryModel = model("Story", new Schema({ id: { type: String, required: true, unique: true }, slug: { type: String, required: true, index: true }, youtube: { type: Schema.Types.Mixed, required: true }, fetchedAt: { type: Date, required: true, index: true }, available: { type: Boolean, default: true } }, timestamps));
export const EditorialModel = model("EditorialMetadata", new Schema({ videoId: { type: String, required: true, unique: true }, title: String, titleBn: String, author: String, artists: [String], genres: [String], character: String, series: String, format: String, synopsis: String, episode: Number, source: String, published: { type: Boolean, default: false }, featured: { type: Boolean, default: false }, reviewedBy: String }, timestamps));
export const PlaylistModel = model("OfficialPlaylist", new Schema({ id: { type: String, required: true, unique: true }, data: Schema.Types.Mixed, fetchedAt: { type: Date, required: true } }, timestamps));
export const LibraryModel = model("UserLibrary", new Schema({ userId: { type: String, unique: true, required: true }, data: Schema.Types.Mixed, revision: { type: Number, default: 0 } }, timestamps));
export const UserPlaylistModel = model("UserPlaylist", new Schema({ id: { type: String, unique: true, required: true }, userId: { type: String, required: true, index: true }, name: String, description: String, storyIds: [String], visibility: { type: String, enum: ["private", "public"], default: "private", index: true } }, timestamps));
export const SettingsModel = model("SiteSettings", new Schema({ key: { type: String, required: true, unique: true }, value: Schema.Types.Mixed }, timestamps));
export const SyncLogModel = model("SyncLog", new Schema({ status: { type: String, enum: ["running", "success", "error"], index: true }, startedAt: Date, finishedAt: Date, videos: Number, playlists: Number, apiCalls: Number, message: String }, timestamps));
export const ContactModel = model("ContactMessage", new Schema({name:String,email:String,kind:String,message:String,status:{type:String,enum:["open","reviewed","resolved"],default:"open"}},timestamps));
export const RateLimitModel = model("RateLimit", new Schema({ key: { type: String, unique: true }, count: Number, expiresAt: { type: Date, expires: 0 } }));
const resourceSchema = () => new Schema({ slug: { type: String, required: true, unique: true }, name: { type: String, required: true }, nameBn: String, description: String, publishedAt: Date, image: String, source: String, published: { type: Boolean, default: false }, data: Schema.Types.Mixed }, timestamps);
export const Resources: Record<string, mongoose.Model<unknown>> = {
  posts: model("CommunityPost",resourceSchema()), authors: model("Author", resourceSchema()), artists: model("Artist", resourceSchema()), characters: model("Character", resourceSchema()), genres: model("Genre", resourceSchema()), series: model("Series", resourceSchema()), announcements: model("Announcement", resourceSchema())
};
// First-party activity remains isolated from cached YouTube records.
export const UserModel = model("User", new Schema({ clerkId: { type: String, unique: true, required: true }, preferences: Schema.Types.Mixed }, timestamps));
export const UserRecords: Record<string, mongoose.Model<unknown>> = Object.fromEntries(["Favorite", "WatchLater", "ListeningProgress", "UserActivity", "Bookmark", "PersonalNote", "Notification"].map(name => [name, model(name, new Schema({ userId: { type: String, required: true, index: true }, storyId: { type: String, index: true }, data: Schema.Types.Mixed }, timestamps))]));
