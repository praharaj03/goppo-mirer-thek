import { recommend } from "@/lib/recommend";
import { z } from "zod";
import { readJson } from "@/lib/request";
import { getCatalog } from "@/lib/catalog";
import { apiError, checkOrigin } from "@/lib/security";
import { searchPage, compact } from "@/lib/catalog-page";
import { filterStories } from "@/lib/discovery";
const ids = z.array(z.string().regex(/^[\w-]{11}$/));
const schema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("shelf"),
    personalized: z.boolean().optional(),
    authors: z.array(z.string().max(150)).max(300),
    artists: z.array(z.string().max(150)).max(300),
    series: z.array(z.string().max(150)).max(500),
    saved: ids.max(500),
    minutes: z.number().min(0).max(600),
    ids: ids.max(3000),
    completed: ids.max(5000),
    interests: z.array(z.string().max(80)).max(30),
  }),
  z.object({ kind: z.literal("ids"), ids: ids.max(100) }),
  z.object({ kind: z.literal("suggest"), q: z.string().trim().max(300) }),
  z.object({
    kind: z.literal("page"),
    filters: z.record(z.string().max(30), z.string().max(300)),
    page: z.number().int().min(1).max(10000),
    ranking: z.enum(["views", "latest"]).optional(),
    ids: ids.max(5000).optional(),
  }),
]);
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const body = schema.parse(await readJson(request, 200000));
    const { stories } = await getCatalog();
    if (body.kind === "shelf") {
      const set = new Set(body.ids);
      return Response.json({
        history: stories.filter((s) => set.has(s.id)).map(compact),
        picks:
          body.personalized === false
            ? []
            : recommend(stories, body).map(({ story, reasons }) => ({ story: compact(story), reasons })),
      });
    }
    if (body.kind === "ids") {
      const set = new Set(body.ids);
      return Response.json(stories.filter((s) => set.has(s.id)).map(compact));
    }
    if (body.kind === "suggest") {
      const matches = filterStories(stories, { q: body.q });
      return Response.json({ stories: matches.slice(0, 5).map(compact) });
    }
    return Response.json(searchPage(stories, body.filters, body.page, 24, body.ranking, body.ids));
  } catch (error) {
    return apiError(error);
  }
}
