import { audited } from "@/lib/audit";
import { randomUUID } from "node:crypto";
import { put } from "@vercel/blob";
import sharp from "sharp";
import { apiError, checkOrigin, HttpError, rateLimit, requireAdmin } from "@/lib/security";
import { readBytes } from "@/lib/request";
import { isUpload } from "@/lib/images";

export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const admin = await requireAdmin("edit");
    await rateLimit("artwork:" + admin, 12);
    const type = request.headers.get("content-type");
    if (!type || !["image/jpeg", "image/png", "image/webp"].includes(type))
      throw new HttpError(415, "Choose a JPEG, PNG or WebP image.");
    const bytes = await readBytes(request, 4 * 1024 * 1024);
    let image: Buffer;
    try {
      const decoder = sharp(bytes, { limitInputPixels: 20_000_000, failOn: "warning" });
      const metadata = await decoder.metadata();
      if (type !== "image/" + metadata.format || (metadata.pages || 1) !== 1) throw new Error();
      // Decode, strip metadata and re-encode before publishing any user-supplied bytes.
      image = await decoder
        .rotate()
        .resize(2000, 2000, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 86 })
        .toBuffer();
    } catch {
      throw new HttpError(400, "Choose a valid still image up to 20 megapixels.");
    }
    const path = "uploads/" + randomUUID() + ".webp";
    const blob = await audited(admin, "artwork", path, {}, { status: "uploaded" }, () =>
      put(path, image, {
        access: "public",
        contentType: "image/webp",
        addRandomSuffix: false,
        allowOverwrite: false,
      }),
    );
    if (!isUpload(blob.url)) throw new HttpError(503, "Check the configured Blob store.");
    return Response.json({ url: blob.url }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
