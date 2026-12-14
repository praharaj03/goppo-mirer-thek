import { readJson } from "@/lib/request";
import { createHash } from "node:crypto";
import { z } from "zod";
import { ContactModel } from "@/lib/models";
import { apiError, checkOrigin, rateLimit } from "@/lib/security";
import { connectDB } from "@/lib/db";
export async function POST(request:Request){try{checkOrigin(request);await connectDB();await rateLimit("contact:global",60);const address=(process.env.VERCEL && request.headers.get("x-vercel-forwarded-for")?.split(",")[0])||"shared";const hash=createHash("sha256").update(address+new Date().toISOString().slice(0,10)).digest("hex");await rateLimit(`contact:${hash}`,5,3600000);const data=z.object({name:z.string().trim().min(1).max(100),email:z.email().max(200),kind:z.enum(["correction","removal","privacy","feedback"]),message:z.string().trim().min(10).max(5000)}).parse(await readJson(request));await ContactModel.create(data);return Response.json({saved:true},{status:201});}catch(e){return apiError(e);}}
