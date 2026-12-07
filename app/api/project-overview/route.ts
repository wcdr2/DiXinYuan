import { getProjectOverview } from "@/lib/project-overview";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await getProjectOverview(), { headers: { "Cache-Control": "no-store" } });
}
