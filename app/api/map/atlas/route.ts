import { getMapAtlas } from "@/lib/map-atlas-runtime";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { data, revision, checkedAt } = await getMapAtlas();
    const etag = '"' + revision + '"';
    const headers = { ETag: etag, "Cache-Control": "no-store", "X-Atlas-Checked-At": checkedAt };
    if (request.headers.get("if-none-match") === etag) {
      return new Response(null, { status: 304, headers });
    }
    return Response.json(data, { headers });
  } catch {
    return new Response(null, { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "5" } });
  }
}
