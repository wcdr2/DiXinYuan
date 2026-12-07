import { notFound } from "next/navigation";
import { GraphExplorer } from "@/components/graph-explorer";
import { getGraphScope, getGraphSnapshot } from "@/lib/knowledge-graph-runtime";
import { isLocale } from "@/lib/data";
import type { GraphElementClass } from "@/lib/types";

interface GraphPageProps {
  params: Promise<{ lang: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const dynamic = "force-dynamic";

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function resolveInitialClass(value: string | undefined): GraphElementClass | "all" {
  if (value === "subject" || value === "goal" || value === "content" || value === "activity" || value === "evaluation") {
    return value;
  }
  return "all";
}

export default async function GraphPage({ params, searchParams }: GraphPageProps) {
  const [{ lang }, rawSearchParams] = await Promise.all([params, searchParams]);

  if (!isLocale(lang)) {
    notFound();
  }

  const { dataset, region, revision, structureVersion, totals } = getGraphScope(await getGraphSnapshot(), firstValue(rawSearchParams.region));
  const initialClass = resolveInitialClass(firstValue(rawSearchParams.class));

  return (
    <div className="graph-page graph-page--fullscreen">
      <GraphExplorer locale={lang} dataset={dataset} revision={revision} structureVersion={structureVersion}
        totals={totals} activeRegion={region} initialClass={initialClass}
        initialEntity={dataset.entities.find(node => node.id === firstValue(rawSearchParams.entity))?.id} />
    </div>
  );
}
