import { connectDB } from "@/lib/db";
import { publicPlaylist } from "@/lib/playlists";
import { apiError, HttpError } from "@/lib/security";
import { z } from "zod";
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    z.string().uuid().parse(id);
    await connectDB();
    const playlist = await publicPlaylist(id);
    if (!playlist) throw new HttpError(404, "Playlist not found or private.");
    return Response.json(playlist);
  } catch (e) {
    return apiError(e);
  }
}
