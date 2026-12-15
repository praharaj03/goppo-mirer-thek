import { readJson } from "@/lib/request";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { LibraryModel, UserPlaylistModel } from "@/lib/models";
import { apiError, checkOrigin, HttpError, rateLimit, requireUser } from "@/lib/security";
import { librarySchema } from "@/lib/validation";
async function write<T>(operation: () => Promise<T>) {
  const db = await connectDB();
  return process.env.GMT_TRANSACTIONS === "true" ? db.connection.transaction(operation) : operation();
}
export async function GET() {
  try {
    const userId = await requireUser();
    await connectDB();
    const doc = await LibraryModel.findOne({ userId }).lean();
    return Response.json(
      { data: doc?.data || null, revision: doc?.revision || 0 },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return apiError(e);
  }
}
export async function PUT(request: Request) {
  try {
    checkOrigin(request);
    const userId = await requireUser();
    await rateLimit(`library:${userId}`, 30);
    const body = z
      .object({ data: librarySchema, revision: z.number().int().nonnegative() })
      .parse(await readJson(request, 2 * 1024 * 1024));
    const { data } = body;
    await connectDB();
    if (new Set(data.playlists.map((p) => p.id)).size !== data.playlists.length)
      throw new HttpError(400, "Duplicate playlist identifier.");
    return await write(async () => {
      let doc = await LibraryModel.findOne({ userId });
      if (!doc) {
        if (body.revision !== 0)
          throw new HttpError(409, "This library was removed or reset. Reload before saving.");
        try {
          doc = await LibraryModel.create({ userId, data, revision: 1 });
        } catch (error) {
          if ((error as { code?: number }).code !== 11000) throw error;
          throw new HttpError(409, "Your library changed on another device. Reload before saving.");
        }
      } else {
        doc = await LibraryModel.findOneAndUpdate(
          { userId, revision: body.revision },
          { $set: { data }, $inc: { revision: 1 } },
          { new: true },
        );
        if (!doc) throw new HttpError(409, "Your library changed on another device. Reload before saving.");
      }
      // The owner document governs every read. Reconcile IDs independently.
      for (const p of data.playlists)
        await UserPlaylistModel.updateOne({ userId, id: p.id }, { $set: { ...p, userId } }, { upsert: true });
      await UserPlaylistModel.deleteMany({ userId, id: { $nin: data.playlists.map((p) => p.id) } });
      return Response.json({ revision: doc.revision });
    });
  } catch (e) {
    if ((e as { code?: number }).code === 11000)
      return apiError(new HttpError(409, "A playlist ID is already in use. Reload before retrying."));
    return apiError(e);
  }
}
export async function DELETE(request: Request) {
  try {
    checkOrigin(request);
    const userId = await requireUser();
    await rateLimit("library-delete:" + userId, 5);
    await connectDB();
    await write(async () => {
      await LibraryModel.deleteMany({ userId });
      await UserPlaylistModel.deleteMany({ userId });
    });
    return Response.json({ deleted: true });
  } catch (e) {
    return apiError(e);
  }
}
