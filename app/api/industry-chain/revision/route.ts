import { getIndustryChainAnalysis } from "@/lib/industry-chain-runtime";

export const dynamic = "force-dynamic";

export async function GET() {
  const { revision, status } = await getIndustryChainAnalysis();
  return Response.json({ revision, status }, { headers: { "Cache-Control": "no-store" } });
}
