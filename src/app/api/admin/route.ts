import { connectDB } from "@/lib/db";
import { EditorialModel, RateLimitModel, SettingsModel, SyncLogModel } from "@/lib/models";
import { apiError, requireAdmin } from "@/lib/security";
export async function GET() {
  try { await requireAdmin();await connectDB();const [logs,metadata,settings,quota]=await Promise.all([SyncLogModel.find().sort({startedAt:-1}).limit(20).lean(),EditorialModel.find().lean(),SettingsModel.find({key:{$in:["homepage","site"]}}).lean(),RateLimitModel.findOne({key:`youtube:${new Date().toISOString().slice(0,10)}`}).lean()]);return Response.json({logs,metadata,settings,apiCalls:quota?.count||0,budget:Number(process.env.YOUTUBE_DAILY_REQUEST_LIMIT||8000)}); }catch(e){return apiError(e);}
}
