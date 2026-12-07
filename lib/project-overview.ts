import "server-only";
import { getArticles, getGraphDataset, getSources } from "./data";

type Availability = "live" | "stale" | "archive";
type Reading<T> = { data: T; status: Availability; checkedAt: string | null };
type Coverage = { articles: number; guangxi: number; publishers: number; sources: number };
type Graph = { edges: number; revision: string | null; generatedAt: string | null };
export type ProjectOverview = { coverage: Reading<Coverage>; graph: Reading<Graph> };

const state = globalThis as typeof globalThis & {
  projectOverviewCache?: { result?: ProjectOverview; pending?: Promise<ProjectOverview>; until: number };
};
const cache = (state.projectOverviewCache ??= { until: 0 } as NonNullable<typeof state.projectOverviewCache>);
const base = process.env.JAVA_API_BASE_URL?.replace(/\/+$/, "");

async function read(path: string) {
  const response = await fetch(base + "/api/v1/project-overview/" + path, {
    cache: "no-store", signal: AbortSignal.timeout(6500),
  });
  if (!response.ok) throw new Error("Project overview HTTP " + response.status);
  return response.json();
}

function count(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function timestamp(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

async function coverage(): Promise<Reading<Coverage>> {
  const { counts, checkedAt } = await read("coverage");
  if (!counts || ![counts.articles, counts.guangxi, counts.publishers, counts.sources].every(count)
      || counts.guangxi > counts.articles || !timestamp(checkedAt)) throw new Error("Invalid public coverage");
  return { data: counts, status: "live", checkedAt };
}

async function graph(): Promise<Reading<Graph>> {
  const data = await read("graph");
  if (!count(data?.edges) || !data.revision || !timestamp(data.generatedAt)) throw new Error("Invalid graph summary");
  return { data, status: "live", checkedAt: new Date().toISOString() };
}

function archivedCoverage(): Coverage {
  const articles = getArticles();
  return {
    articles: articles.length, guangxi: articles.filter(article => article.isGuangxiRelated).length,
    publishers: new Set(articles.map(article => article.sourceName)).size,
    sources: getSources().filter(source => source.isActive && source.whitelistEntityId).length,
  };
}

async function resolveReading<T>(load: () => Promise<Reading<T>>, previous: Reading<T> | undefined,
    archive: () => T): Promise<Reading<T>> {
  if (base && process.env.DISABLE_BACKEND_FETCH !== "1" && process.env.NEXT_PHASE !== "phase-production-build") {
    try { return await load(); }
    catch (error) { console.warn(error instanceof Error ? error.message : "Project overview unavailable"); }
  }
  if (previous) return previous.status === "live" ? { ...previous, status: "stale" } : previous;
  return { data: archive(), status: "archive", checkedAt: null };
}

export function getProjectOverview(): Promise<ProjectOverview> {
  if (cache.result && Date.now() < cache.until) return Promise.resolve(cache.result);
  cache.pending ??= Promise.all([
    resolveReading(coverage, cache.result?.coverage, archivedCoverage),
    resolveReading(graph, cache.result?.graph, () => ({
      edges: getGraphDataset().edges.length, revision: null, generatedAt: null,
    })),
  ]).then(([coverage, graph]) => {
    cache.until = Date.now() + 15_000;
    return cache.result = { coverage, graph };
  }).finally(() => { cache.pending = undefined; });
  return cache.pending;
}
