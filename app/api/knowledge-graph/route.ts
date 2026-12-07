import { getGraphDetail, getGraphSnapshot } from "@/lib/knowledge-graph-runtime";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const graph = await getGraphSnapshot();
  const headers = { "Cache-Control": "no-store" };
  const id = params.get("entity");
  if (!id) return Response.json({ revision: graph.revision, structureVersion: graph.structureVersion }, { headers });
  if (params.get("revision") !== graph.revision) return new Response(null, { status: 409, headers });
  const layers = params.get("layers");
  const detail = getGraphDetail(graph, id, params.get("region") ?? undefined,
    layers === null ? undefined : new Set(layers.split(",")));
  return detail ? Response.json(detail, { headers }) : new Response(null, { status: 404, headers });
}
