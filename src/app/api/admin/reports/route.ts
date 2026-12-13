import { z } from "zod";
import { connectDB } from "@/lib/db";
import { ContactModel } from "@/lib/models";
import { apiError, checkOrigin, requireAdmin } from "@/lib/security";
export async function GET(){try{await requireAdmin();await connectDB();return Response.json(await ContactModel.find().sort({createdAt:-1}).limit(100).lean());}catch(e){return apiError(e);}}
export async function PATCH(request:Request){try{checkOrigin(request);await requireAdmin();const data=z.object({id:z.string().regex(/^[a-f0-9]{24}$/i),status:z.enum(["open","reviewed","resolved"])}).parse(await request.json());await connectDB();await ContactModel.updateOne({_id:data.id},{$set:{status:data.status}});return Response.json({saved:true});}catch(e){return apiError(e);}}
