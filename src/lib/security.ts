import { auth, clerkClient } from "@clerk/nextjs/server";
import { connectDB } from "./db";
import { RateLimitModel } from "./models";
import { HttpError } from "./errors";
export { HttpError } from "./errors";
export async function requireUser() {
  if (!process.env.CLERK_SECRET_KEY || !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) throw new HttpError(503, "Sign-in is not configured. You can still browse and save stories on this device.");
  const { userId } = await auth();
  if (!userId) throw new HttpError(401, "Please sign in to sync your library.");
  return userId;
}
import {allows,type Permission} from "./roles";
export async function staff(permission:Permission="overview"){
 const userId=await requireUser();
 const owners=(process.env.ADMIN_USER_IDS||"").split(",").map(id=>id.trim());
 const role=owners.includes(userId)?"super_admin":(await (await clerkClient()).users.getUser(userId)).publicMetadata.role;
 if(!allows(role,permission))throw new HttpError(403,"This operation is restricted to authorized staff.");
 return {userId,role};
}
export async function requireAdmin(permission:Permission="manage"){
 return (await staff(permission)).userId;
}
export function checkOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const source = request.headers.get("sec-fetch-site");
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  const allowed = new URL(request.url).origin;
  if (!origin || (source && source !== "same-origin") ||
      (origin !== allowed && (!site || origin !== new URL(site).origin)))
    throw new HttpError(403, "Request origin is not permitted.");
}
export async function rateLimit(key: string, max = 60, windowMs = 60000) {
  await connectDB();
  const bucket = Math.floor(Date.now() / windowMs);
  const result = await RateLimitModel.findOneAndUpdate({ key: `${key}:${bucket}` }, { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((bucket + 2) * windowMs) } }, { upsert: true, returnDocument: "after" });
  if (result.count > max) throw new HttpError(429, "Too many requests. Please try again shortly.");
}
export function apiError(error: unknown) {
  if (error instanceof HttpError) return Response.json({ error: error.message }, { status: error.status });
  if (error instanceof Error && error.name === "ZodError") return Response.json({ error: "Please check the submitted fields." }, { status: 400 });
  console.error("GMT server operation failed:", error instanceof Error ? error.name : "Unknown error");
  return Response.json({ error: "This service is unavailable. Please check the server configuration and try again." }, { status: 503 });
}
