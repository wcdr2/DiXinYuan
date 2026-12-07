import { getGraphSnapshot } from "@/lib/knowledge-graph-runtime";
import { cache } from "react";
import { getIndustryChainAnalysis } from "@/lib/industry-chain-runtime";
import { buildWordCloud, cloudWindow, keywordIdentity } from "@/lib/news-insights";
import { prepareChronicle } from "@/lib/word-chronicle";
import "server-only";

import {
  filterArticles,
  getArticleBySlug,
  getArticles,
  getLogs,
  getMapDataset,
  getRelatedArticles,
  getSources,
  getSummaryMetrics,
  getWordCloudItems,
  paginateArticles,
  rankRelatedArticles,
  type ArticleFilters,
} from "@/lib/data";
import type {
  Article,
  ArticleCategory,
  ArticlePage,
  CrawlLog,
  GraphDataset,
  IndustryChainPreviewData,
  MapDataset,
  Source,
  SummaryMetrics,
  WordCloudItem,
} from "@/lib/types";

const API_BASE_URL = process.env.JAVA_API_BASE_URL?.replace(/\/+$/, "") ?? "";
const BACKEND_REVALIDATE_SECONDS = 300;
const DISABLE_BACKEND_FETCH =
  process.env.DISABLE_BACKEND_FETCH === "1" || process.env.NEXT_PHASE === "phase-production-build";

function hasBackendApi() {
  return !DISABLE_BACKEND_FETCH && API_BASE_URL.length > 0;
}

async function fetchFromBackend<T>(path: string, fallback: () => T, fresh = false, onNotFound?: () => T): Promise<T> {
  if (!hasBackendApi()) {
    return fallback();
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      signal: AbortSignal.timeout(15000),
      ...(fresh ? { cache: "no-store" as const } : { next: { revalidate: BACKEND_REVALIDATE_SECONDS } }),
      headers: {
        Accept: "application/json",
      },
    });
    if (response.status === 404 && onNotFound) return onNotFound();
    if (!response.ok) {
      return fallback();
    }
    const payload = (await response.json()) as T | null;
    return payload === null ? fallback() : payload;
  } catch {
    return fallback();
  }
}

function appendParam(params: URLSearchParams, key: string, value: string | undefined) {
  if (value && value !== "all") {
    params.set(key, value);
  }
}

// Read every server page; never silently truncate analysis input at 2,000 articles.
const articleBatch = cache(async (filters?: ArticleFilters) => {
  const archive = () => ({ articles: filters ? filterArticles(filters) : getArticles(), archived: true });
  if (!hasBackendApi()) return archive();
  try {
    const readPage = async (page: number) => {
      const params = new URLSearchParams({page: String(page), pageSize: "60"});
      for (const key of ["query", "category", "source", "region", "guangxi", "sort", "from", "to", "language", "keyword"] as const)
        appendParam(params, key, filters?.[key]);
      const result = await fetchFromBackend<ArticlePage | null>("/api/v1/news/page?" + params, () => null);
      if (!result) throw new Error("Incomplete backend article collection");
      return result;
    };
    const first = await readPage(1);
    const all = [...first.content];
    for (let page = 2; page <= first.totalPages; page += 4) {
      const pages = await Promise.all(Array.from({length: Math.min(4, first.totalPages - page + 1)}, (_, i) => readPage(page + i)));
      all.push(...pages.flatMap((result) => result.content));
    }
    return { articles: [...new Map(all.map((article) => [article.id, article])).values()], archived: false };
  } catch {
    // A whole snapshot fallback avoids mixing current and archived pages.
    return archive();
  }
});

export const getRuntimeArticles = cache(async (filters?: ArticleFilters) => (await articleBatch(filters)).articles);

export async function getRuntimeArticlePage(filters: ArticleFilters, fresh = false, onArchive?: () => void): Promise<ArticlePage> {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.max(1, Math.min(filters.pageSize ?? 24, 60));
  const params = new URLSearchParams();
  appendParam(params, "query", filters.query);
  appendParam(params, "category", filters.category);
  appendParam(params, "source", filters.source);
  appendParam(params, "region", filters.region);
  appendParam(params, "guangxi", filters.guangxi);
  appendParam(params, "sort", filters.sort);
  for (const key of ["from", "to", "language", "keyword"] as const) appendParam(params, key, filters[key]);
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));

  return fetchFromBackend<ArticlePage>(
    `/api/v1/news/page?${params.toString()}`,
    () => {
      onArchive?.();
      return paginateArticles(filterArticles(filters), page, pageSize);
    },
    fresh,
  );
}

export async function getRuntimeArticleBySlug(slug: string, onArchive?: () => void): Promise<Article | undefined> {
  return fetchFromBackend<Article | undefined>(
    `/api/v1/news/${encodeURIComponent(slug)}`,
    () => { onArchive?.(); return getArticleBySlug(slug); },
    true,
    () => undefined,
  );
}

export async function getRuntimeRelatedArticles(article: Article): Promise<Article[]> {
  if (!hasBackendApi()) {
    return getRelatedArticles(article);
  }
  const topics = [...new Set(article.keywords.filter(Boolean).map(term => keywordIdentity(term).id))].slice(0, 3);
  const pages = await Promise.all(topics.map(keyword => getRuntimeArticlePage({ keyword, pageSize: 12 })));
  const pool = pages.flatMap(page => page.content);
  return rankRelatedArticles(article, pool).slice(0, 3);
}

export async function getRuntimeSources(): Promise<Source[]> {
  return fetchFromBackend<Source[]>("/api/v1/sources", getSources);
}

export async function getRuntimeMapDataset(onArchive?: () => void): Promise<MapDataset> {
  return fetchFromBackend<MapDataset>("/api/v1/datasets/map", () => { onArchive?.(); return getMapDataset(); });
}

export async function getRuntimeIndustryChainPreviewData(): Promise<IndustryChainPreviewData> {
  const { dataset, status } = await getIndustryChainAnalysis();
  const dashboard = dataset.dashboard;
  const heatIndex = dashboard?.scaleAmount ?? dataset.phases.reduce((total, phase) => total + phase.heatScore, 0);

  return {
    status,
    phases: dataset.phases.slice(0, 3).map((phase) => ({
      phase: phase.phase,
      labelZh: phase.labelZh,
      labelEn: phase.labelEn,
      heatScore: phase.heatScore,
    })),
    heatIndex,
    forecastIndex: dashboard?.forecastScaleAmount ?? heatIndex,
    confidence: dataset.summary.averageConfidence,
  };
}

export async function getRuntimeGraphDataset(): Promise<GraphDataset> {
  return getGraphSnapshot();
}

export async function getRuntimeLogs(): Promise<CrawlLog[]> {
  return fetchFromBackend<CrawlLog[]>("/api/v1/logs/latest", getLogs);
}

export async function getRuntimeSummaryMetrics(): Promise<SummaryMetrics> {
  return fetchFromBackend<SummaryMetrics>("/api/v1/datasets/summary", getSummaryMetrics);
}

export async function getRuntimeGraphPreview() {
  const graph = await getRuntimeGraphDataset();
  return { entityCount: graph.entities.length, edgeCount: graph.edges.length, entities: graph.entities.slice(0, 6) };
}

const getCloudPeriod = cache(async (days: number) => {
  const now = new Date();
  const { previousFrom, to } = cloudWindow(days, now);
  return { ...await articleBatch({ from: previousFrom, to }), now };
});

export const getRuntimeChronicle = cache(async (days: number) => {
  const { articles, now, archived } = await getCloudPeriod(days);
  return { ...prepareChronicle(articles, days, now), archived };
});

export const getRuntimeWordCloud = cache(async (days = 30) => {
  const { articles, now } = await getCloudPeriod(days);
  return buildWordCloud(articles, days, now);
});
export async function getRuntimeWordCloudItems(category?: ArticleCategory | "all"): Promise<WordCloudItem[]> {
  const cloud = await getRuntimeWordCloud(30);
  return cloud.groups.find((group) => group.category === (category ?? "all"))?.items ?? [];
}

export async function getRuntimeCollectionStatus(): Promise<{status: string; startedAt?: string; finishedAt?: string}> {
  return fetchFromBackend("/api/v1/collection-status", () => ({status: "unknown"}));
}
