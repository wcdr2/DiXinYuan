import "server-only";
import { createHash } from "node:crypto";
import { getArticles, getIndustryChainDataset } from "./data";
import { buildIndustryChainDataset } from "./industry-chain-model.mjs";
import type { Article, ArticlePage, IndustryChainDataset } from "./types";

type Analysis = {
  dataset: IndustryChainDataset;
  catalog: Article[];
  revision: string;
  status: "live" | "stale" | "archive";
};
type AnalysisCache = { result?: Analysis; pending?: Promise<Analysis>; checkAfter: number };
// The server component and revision route can be compiled in separate Next.js bundles.
const server = globalThis as typeof globalThis & { industryChainAnalysis?: AnalysisCache };
const state = (server.industryChainAnalysis ??= { checkAfter: 0 });
const baseUrl = process.env.JAVA_API_BASE_URL?.replace(/\/+$/, "");

async function readNews<T>(path: string): Promise<T> {
  const response = await fetch(baseUrl + "/api/v1/news" + path, {
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error("News catalog returned " + response.status);
  return response.json();
}

async function readCatalog(): Promise<Article[]> {
  // The list endpoint uses a single ordered query with a hard limit of 2,000.
  const batch = await readNews<Article[]>("?limit=2000");
  if (!Array.isArray(batch)) throw new Error("Invalid news catalog");
  if (batch.length < 2000) return batch.filter(article => Date.parse(article.publishedAt) <= Date.now());

  const page = (number: number) => readNews<ArticlePage>("/page?pageSize=60&page=" + number);
  for (let attempt = 0; attempt < 2; attempt++) {
    const head = await page(1);
    const articles = [...head.content];
    let consistent = true;
    for (let n = 2; n <= head.totalPages && consistent; n += 4) {
      const pages = await Promise.all(Array.from({ length: Math.min(4, head.totalPages - n + 1) }, (_, i) => page(n + i)));
      consistent = pages.every((p, i) => p.page === n + i && p.totalElements === head.totalElements);
      for (const part of pages) articles.push(...part.content);
    }
    if (!consistent || articles.length !== head.totalElements || new Set(articles.map(a => a.id)).size !== articles.length) continue;
    const check = await page(1);
    if (check.totalElements === head.totalElements && check.content.every((a, i) => a.id === head.content[i]?.id)) return articles;
  }
  throw new Error("News catalog changed during pagination");
}

function archive(): Analysis {
  const dataset = getIndustryChainDataset();
  return { dataset, catalog: getArticles(), revision: "archive-" + dataset.updatedAt, status: "archive" };
}

async function updateAnalysis(): Promise<Analysis> {
  if (!baseUrl || process.env.DISABLE_BACKEND_FETCH === "1") return state.result ?? archive();
  try {
    const catalog = await readCatalog();
    catalog.sort((a, b) => a.id.localeCompare(b.id));
    const hash = createHash("sha256");
    for (const a of catalog) {
      // A crawler seeing unchanged content again must not advance the analysis version.
      hash.update(JSON.stringify([a.id, a.slug, a.title, a.summary, a.sourceName, a.sourceUrl, a.originalUrl,
        a.publishedAt, a.category, a.keywords, a.regionTags, a.isGuangxiRelated, a.entityIds]) + "\n");
    }
    const revision = hash.digest("hex");
    if (state.result?.revision === revision) return { ...state.result, status: "live" };
    return { dataset: buildIndustryChainDataset(catalog), catalog, revision, status: "live" };
  } catch (error) {
    console.warn("Industry chain catalog refresh failed:", error instanceof Error ? error.message : "unknown error");
    if (state.result && state.result.status !== "archive") return { ...state.result, status: "stale" };
    return state.result ?? archive();
  }
}

export function getIndustryChainAnalysis(): Promise<Analysis> {
  if (state.pending) return state.pending;
  if (state.result && Date.now() < state.checkAfter) return Promise.resolve(state.result);
  state.pending = updateAnalysis().then(result => {
    state.result = result;
    state.checkAfter = Date.now() + 15_000;
    return result;
  }).finally(() => { state.pending = undefined; });
  return state.pending;
}
