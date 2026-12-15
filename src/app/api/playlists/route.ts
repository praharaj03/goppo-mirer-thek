import { connectDB } from "@/lib/db";
import { UserPlaylistModel } from "@/lib/models";
import { publicPlaylist } from "@/lib/playlists";
import { apiError } from "@/lib/security";
export async function GET() {
  try {
    if (!process.env.MONGODB_URI) return Response.json([]);
    await connectDB();
    const rows = await UserPlaylistModel.find({ visibility: "public", discoverable: true })
      .select("id")
      .sort({ updatedAt: -1 })
      .limit(12)
      .lean();
    const playlists = await Promise.all(rows.map((row) => publicPlaylist(row.id)));
    return Response.json(
      playlists.filter((p) => p?.discoverable),
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return apiError(e);
  }
}
