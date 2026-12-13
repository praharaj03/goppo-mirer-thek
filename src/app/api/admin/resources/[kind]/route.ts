import { connectDB } from "@/lib/db";
import { Resources } from "@/lib/models";
import { apiError, checkOrigin, HttpError, requireAdmin } from "@/lib/security";
import { resourceSchema } from "@/lib/validation";
async function resource(params: Promise<{kind:string}>) {const {kind}=await params;if(!Object.hasOwn(Resources,kind))throw new HttpError(404,"Resource not found.");await requireAdmin();await connectDB();return Resources[kind];}
export async function GET(_request: Request,{params}:{params:Promise<{kind:string}>}) {try {const model=await resource(params);return Response.json(await model.find().lean());}catch(e){return apiError(e);}}
export async function PUT(request: Request,{params}:{params:Promise<{kind:string}>}) {try{checkOrigin(request);const model=await resource(params);const data=resourceSchema.parse(await request.json());await model.updateOne({slug:data.slug},{$set:data},{upsert:true});return Response.json({saved:true});}catch(e){return apiError(e);}}
export async function DELETE(request: Request,{params}:{params:Promise<{kind:string}>}) {try{checkOrigin(request);const model=await resource(params);const slug=new URL(request.url).searchParams.get("slug");if(!slug||!/^[a-z0-9-]+$/.test(slug))throw new HttpError(400,"Invalid resource slug.");await model.deleteOne({slug});return Response.json({deleted:true});}catch(e){return apiError(e);}}
