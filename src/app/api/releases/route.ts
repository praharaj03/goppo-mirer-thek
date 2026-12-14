import { getCatalog } from "@/lib/catalog";

export async function GET() {
  const { releaseVersion } = await getCatalog();
  return Response.json({ version: releaseVersion }, { headers: { "Cache-Control": "no-store" } });
}
