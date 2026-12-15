import { audited } from "@/lib/audit";
import { readJson } from "@/lib/request";
import { connectDB } from "@/lib/db";
import { Resources } from "@/lib/models";
import { apiError, checkOrigin, HttpError, rateLimit, requireAdmin } from "@/lib/security";
import { resourceSchema } from "@/lib/validation";
async function resource(params: Promise<{ kind: string }>) {
  const { kind } = await params;
  if (!Object.hasOwn(Resources, kind)) throw new HttpError(404, "Resource not found.");
  const userId = await requireAdmin("edit");
  await rateLimit("resources:" + userId);
  await connectDB();
  return { model: Resources[kind], userId, kind };
}
export async function GET(_request: Request, { params }: { params: Promise<{ kind: string }> }) {
  try {
    const { model, userId, kind } = await resource(params);
    return Response.json(await model.find().lean());
  } catch (e) {
    return apiError(e);
  }
}
export async function PUT(request: Request, { params }: { params: Promise<{ kind: string }> }) {
  try {
    checkOrigin(request);
    const { model, userId, kind } = await resource(params);
    const data = resourceSchema.parse(await readJson(request));
    const existing = await model.exists({ slug: data.slug, published: true });
    const publishedAt = data.published && !existing ? { publishedAt: new Date() } : {};
    await audited(
      userId,
      "resource.save",
      kind + "/" + data.slug,
      { published: !!existing },
      { published: data.published },
      async () =>
        model.updateOne(
          { slug: data.slug },
          { $set: { ...data, ...publishedAt }, ...(!data.image ? { $unset: { image: "" } } : {}) },
          { upsert: true },
        ),
    );
    return Response.json({ saved: true });
  } catch (e) {
    return apiError(e);
  }
}
export async function DELETE(request: Request, { params }: { params: Promise<{ kind: string }> }) {
  try {
    checkOrigin(request);
    const { model, userId, kind } = await resource(params);
    const slug = new URL(request.url).searchParams.get("slug");
    if (!slug || slug.length > 100 || !/^[a-z0-9-]+$/.test(slug))
      throw new HttpError(400, "Invalid resource slug.");
    await audited(userId, "resource.delete", kind + "/" + slug, {}, { status: "deleted" }, async () =>
      model.deleteOne({ slug }),
    );
    return Response.json({ deleted: true });
  } catch (e) {
    return apiError(e);
  }
}
