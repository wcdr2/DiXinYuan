import "server-only";
import { createHash } from "node:crypto";
import { getArticles, getGraphDataset } from "./data";
import type { Article, EvidenceRef, GraphDataset } from "./types";

type Report = Pick<Article, "id" | "slug" | "title" | "sourceName" | "originalUrl" | "publishedAt">;
type Snapshot = GraphDataset & { revision: string; structureVersion: string; articleIndex: Record<string, Report>; cachedAfterFailure?: boolean };
type Store = { snapshot?: Snapshot; etag?: string; checkAfter: number; pending?: Promise<Snapshot> };
const server = globalThis as typeof globalThis & { knowledgeGraphStore?: Store };
const store = (server.knowledgeGraphStore ??= { checkAfter: 0 } as Store);

function archive(): Snapshot {
  const graph = getGraphDataset();
  const articleIndex = Object.fromEntries(getArticles().map(({ id, slug, title, sourceName, originalUrl, publishedAt }) =>
    [id, { id, slug, title, sourceName, originalUrl, publishedAt }]));
  const revision = "archive-" + createHash("sha256").update(JSON.stringify([graph, articleIndex])).digest("hex");
  return { ...graph, revision, structureVersion: revision, articleIndex };
}

async function load(): Promise<Snapshot> {
  const base = process.env.JAVA_API_BASE_URL?.replace(/\/+$/, "");
  if (base && process.env.DISABLE_BACKEND_FETCH !== "1" && process.env.NEXT_PHASE !== "phase-production-build") {
    try {
      const response = await fetch(base + "/api/v1/datasets/knowledge-graph", {
        cache: "no-store", signal: AbortSignal.timeout(15000),
        headers: store.etag ? { "If-None-Match": store.etag } : {},
      });
      if (response.status === 304 && store.snapshot) return { ...store.snapshot, cachedAfterFailure: false };
      if (!response.ok) throw new Error("HTTP " + response.status);
      const data = await response.json();
      if (data?.schemaVersion !== "research-v1" || !data.revision || !data.structureVersion || !data.articleIndex ||
          !Array.isArray(data.entities) || !Array.isArray(data.edges) || !Array.isArray(data.regionScopes)) {
        throw new Error("Unversioned or incomplete graph");
      }
      store.etag = response.headers.get("etag") ?? undefined;
      return data;
    } catch (error) {
      console.warn("Knowledge graph refresh:", error instanceof Error ? error.message : "unavailable");
    }
  }
  return store.snapshot ? { ...store.snapshot, cachedAfterFailure: true } : archive();
}

export function getGraphSnapshot(): Promise<Snapshot> {
  if (store.snapshot && Date.now() < store.checkAfter) return Promise.resolve(store.snapshot);
  store.pending ??= load().then(snapshot => {
    store.snapshot = snapshot;
    store.checkAfter = Date.now() + 15_000;
    return snapshot;
  }).finally(() => { store.pending = undefined; });
  return store.pending;
}

function selectRegion(graph: Snapshot, requested?: string) {
  const scopes = graph.regionScopes ?? [];
  const cityIds = new Set(scopes.filter(scope => scope.spatialScope === "city").map(scope => scope.id));
  const region = requested && cityIds.has(requested) ? requested : "guangxi";
  const entities = graph.entities.filter(entity => region === "guangxi"
    ? entity.id === "guangxi" || cityIds.has(entity.id)
    : entity.id === region || entity.parentId === region || entity.regionIds?.includes(region));
  return { region, entities, scopes };
}

export function getGraphScope(graph: Snapshot, requested?: string) {
  const { region, entities, scopes } = selectRegion(graph, requested);
  const ids = new Set(entities.map(entity => entity.id));
  const dataset: GraphDataset = {
    taxonomy: graph.taxonomy, regionScopes: scopes,
    entities: entities.map(({ sourceRefs, relatedArticleIds, ...entity }) => ({ ...entity, relatedArticleIds: [] })),
    edges: graph.edges.filter(edge => ids.has(edge.sourceEntityId) && ids.has(edge.targetEntityId))
      .map(({ sourceEntityId, targetEntityId, relationType, weight }) => ({ sourceEntityId, targetEntityId, relationType, weight, evidenceArticleIds: [] })),
  };
  return { region, dataset, revision: graph.revision, structureVersion: graph.structureVersion,
    totals: { nodes: graph.entities.length, edges: graph.edges.length } };
}

export function getGraphDetail(graph: Snapshot, id: string, region?: string, layers?: Set<string>) {
  const entity = graph.entities.find(node => node.id === id);
  if (!entity) return null;
  const scope = region ? selectRegion(graph, region) : undefined;
  const visible = scope && new Set(scope.entities.filter(node => node.id === scope.region || !layers ||
    (node.elementClass && layers.has(node.elementClass))).map(node => node.id));
  const direct = graph.edges.filter(edge => (edge.sourceEntityId === id || edge.targetEntityId === id) &&
    (!visible || (visible.has(edge.sourceEntityId) && visible.has(edge.targetEntityId))));
  const refs = new Map<string, EvidenceRef & { slug?: string }>();
  function add(ref: EvidenceRef) {
    if (ref.kind === "research") {
      refs.set("research:" + (ref.id || ref.url || ref.title), ref);
      return;
    }
    const report = ref.articleId && graph.articleIndex[ref.articleId];
    if (report) refs.set("article:" + report.id, { kind: "article", articleId: report.id, slug: report.slug,
      title: report.title, sourceLabel: report.sourceName, url: report.originalUrl, publishedAt: report.publishedAt });
  }
  entity.sourceRefs?.forEach(add);
  direct.forEach(edge => {
    edge.evidenceRefs?.forEach(add);
    edge.evidenceArticleIds.forEach(addArticle);
  });
  function addArticle(articleId: string) { add({ kind: "article", articleId, title: "", sourceLabel: "" }); }
  entity.relatedArticleIds.forEach(addArticle);
  const byId = new Map(graph.entities.map(node => [node.id, node]));
  const neighbors = direct.slice(0, 20).flatMap(edge => {
    const target = byId.get(edge.sourceEntityId === id ? edge.targetEntityId : edge.sourceEntityId);
    return target ? [{ id: target.id, name: target.name, elementClass: target.elementClass, relationType: edge.relationType }] : [];
  });
  const { sourceRefs, relatedArticleIds, ...node } = entity;
  return { entity: node, revision: graph.revision, neighbors, count: refs.size, refs: [...refs.values()].slice(0, 16) };
}
export type GraphDetail = NonNullable<ReturnType<typeof getGraphDetail>>;
