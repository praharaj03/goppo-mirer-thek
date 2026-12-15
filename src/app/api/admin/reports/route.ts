import { audited } from "@/lib/audit";
import { readJson } from "@/lib/request";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { ContactModel } from "@/lib/models";
import { apiError, checkOrigin, rateLimit, requireAdmin } from "@/lib/security";
export async function GET() {
  try {
    await requireAdmin("moderate");
    await connectDB();
    return Response.json(await ContactModel.find().sort({ createdAt: -1 }).limit(100).lean());
  } catch (e) {
    return apiError(e);
  }
}
export async function PATCH(request: Request) {
  try {
    checkOrigin(request);
    const userId = await requireAdmin("moderate");
    await rateLimit("reports:" + userId);
    const data = z
      .object({ id: z.string().regex(/^[a-f0-9]{24}$/i), status: z.enum(["open", "reviewed", "resolved"]) })
      .parse(await readJson(request));
    await connectDB();
    const old = await ContactModel.findById(data.id).select("status").lean();
    if (!old) return Response.json({ error: "Unknown report." }, { status: 404 });
    await audited(
      userId,
      "report.status",
      data.id,
      { status: old.status },
      { status: data.status },
      async () => ContactModel.updateOne({ _id: data.id }, { $set: { status: data.status } }),
    );
    return Response.json({ saved: true });
  } catch (e) {
    return apiError(e);
  }
}
