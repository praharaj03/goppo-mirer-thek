import { connectDB } from "@/lib/db";
import { UserPlaylistModel } from "@/lib/models";
import { apiError, HttpError } from "@/lib/security";
import { z } from "zod";
export async function GET(_request: Request, { params }: {params:Promise<{id:string}>}) {
  try { const {id}=await params; z.string().uuid().parse(id); await connectDB(); const playlist=await UserPlaylistModel.findOne({id,visibility:"public"}).select("id name description storyIds visibility updatedAt -_id").lean(); if(!playlist)throw new HttpError(404,"Playlist not found or private."); return Response.json(playlist); } catch(e){return apiError(e);}
}
