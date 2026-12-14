import { readJson } from "@/lib/request";
import { connectDB } from "@/lib/db";
import { EditorialModel } from "@/lib/models";
import { apiError, checkOrigin, rateLimit, requireAdmin } from "@/lib/security";
import { editorialSchema } from "@/lib/validation";
export async function PUT(request: Request) {
  try {checkOrigin(request);const userId=await requireAdmin();await rateLimit(`editorial:${userId}`);const data=editorialSchema.parse(await readJson(request));await connectDB();await EditorialModel.updateOne({videoId:data.videoId},{$set:{...data,reviewedBy:userId}},{upsert:true});return Response.json({saved:true});}catch(e){return apiError(e);}
}
