import { createHash } from "node:crypto";
import { z } from "zod";
import type { Story } from "./types";
import { rateLimit } from "./security";
const cache = new Map<string, { expires: number; vector: number[] }>();
const response = z.object({
  data: z
    .array(z.object({ index: z.number().int().min(0), embedding: z.array(z.number()).min(2).max(8192) }))
    .max(65),
});
export function cosine(a: number[], b: number[]) {
  if (a.length !== b.length) return 0;
  const dot = (x: number[], y: number[]) => x.reduce((sum, v, i) => sum + v * y[i], 0);
  return dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b)) || 0;
}
export async function semantic(stories: Story[], q: string) {
  const url = process.env.GMT_EMBEDDING_URL,
    key = process.env.GMT_EMBEDDING_KEY,
    model = process.env.GMT_EMBEDDING_MODEL;
  const scores = new Map<string, number>();
  if (!url || !key || !model || !url.startsWith("https://") || !process.env.MONGODB_URI) return scores;
  // Only independently supplied editorial summaries are eligible. Never forward descriptions or history.
  const docs = stories.filter((s) => s.synopsis && s.editorialSource).slice(0, 64);
  if (!docs.length) return scores;
  const texts = [q, ...docs.map((s) => s.synopsis!.slice(0, 800))];
  const hashes = texts.map((t) =>
    createHash("sha256")
      .update(JSON.stringify([url, model, t]))
      .digest("hex"),
  );
  const missing = hashes.flatMap((hash, i) => ((cache.get(hash)?.expires || 0) > Date.now() ? [] : [i]));
  if (missing.length) {
    await rateLimit("finder:embeddings", 10);
    await rateLimit("finder:day", 300, 86400000);
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({ model, input: missing.map((i) => texts[i]) }),
      signal: AbortSignal.timeout(4500),
      redirect: "error",
      cache: "no-store",
    });
    if (!res.ok) return scores;
    for (const row of response.parse(await res.json()).data) {
      const i = missing[row.index];
      if (i === undefined) continue;
      if (cache.size >= 512) cache.delete(cache.keys().next().value!);
      cache.set(hashes[i], { vector: row.embedding, expires: Date.now() + (i ? 86400000 : 300000) });
    }
  }
  const vector = cache.get(hashes[0])?.vector;
  if (vector)
    docs.forEach((s, i) => scores.set(s.id, cosine(vector, cache.get(hashes[i + 1])?.vector || [])));
  return scores;
}
