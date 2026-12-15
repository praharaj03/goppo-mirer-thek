import { z } from "zod";
import { checkOrigin, apiError, rateLimit } from "@/lib/security";
import { readJson } from "@/lib/request";
import { getCatalog } from "@/lib/catalog";
import { findStories } from "@/lib/finder";
import { semantic } from "@/lib/embeddings";
const schema = z.object({
  q: z.string().trim().min(2).max(250),
  filters: z.record(z.string().max(30), z.string().max(200)).optional(),
  seed: z
    .string()
    .regex(/^[\w-]{11}$/)
    .optional(),
  enhance: z.boolean().optional(),
});
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const { q, filters, seed, enhance } = schema.parse(await readJson(request, 6000));
    if (process.env.MONGODB_URI) await rateLimit("finder:requests", 120);
    const { stories } = await getCatalog();
    const vectors = enhance ? await semantic(stories, q).catch(() => undefined) : undefined;
    return Response.json({
      results: findStories(
        stories,
        q,
        filters,
        stories.find((s) => s.id === seed),
        vectors,
      ),
      enhanced: !!vectors?.size,
    });
  } catch (error) {
    return apiError(error);
  }
}
