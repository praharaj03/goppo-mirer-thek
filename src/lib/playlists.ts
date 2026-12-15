import { ShelfRestriction } from "./community-models";
import { LibraryModel, UserPlaylistModel } from "./models";
import type { PersonalPlaylist } from "./types";

// A projection only reserves an ID. An obsolete projection can never disclose old content.
export async function publicPlaylist(id: string): Promise<PersonalPlaylist | null> {
  const owner = await UserPlaylistModel.findOne({ id }).select("userId").lean();
  if (!owner || (await ShelfRestriction.exists({ id, hidden: true }))) return null;
  const doc = await LibraryModel.findOne({ userId: owner.userId, "data.playlists.id": id })
    .select({ "data.playlists": { $elemMatch: { id } }, _id: 0 })
    .lean();
  const p = doc?.data?.playlists?.[0];
  if (!p || p.visibility !== "public" || p.id !== id) return null;
  return {
    id,
    coverId: p.coverId,
    discoverable: !!p.discoverable,
    name: p.name,
    description: p.description || "",
    storyIds: p.storyIds,
    visibility: "public",
    updatedAt: p.updatedAt,
  };
}
