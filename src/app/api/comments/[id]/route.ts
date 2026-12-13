import { youtube } from "@/lib/youtube";
import { apiError, rateLimit } from "@/lib/security";
import { z } from "zod";
interface Thread { snippet: { topLevelComment: { snippet: { authorDisplayName: string; textOriginal: string; publishedAt: string; likeCount: number; authorChannelUrl: string } } } }
export async function GET(request: Request, {params}:{params:Promise<{id:string}>}) {
  try { const {id}=await params;z.string().regex(/^[\w-]{11}$/).parse(id);await rateLimit("comments:global",40); const token=new URL(request.url).searchParams.get("pageToken"); if(token&&token.length>500)return Response.json({error:"Invalid page token"},{status:400});const result=await youtube<Thread>("commentThreads",{part:"snippet",videoId:id,maxResults:"20",textFormat:"plainText",...(token?{pageToken:token}:{})});return Response.json({comments:result.items.map(t=>t.snippet.topLevelComment.snippet),nextPageToken:result.nextPageToken||null}); }catch(e){return apiError(e);}
}
