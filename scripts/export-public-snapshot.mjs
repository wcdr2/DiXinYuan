import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { buildIndustryChainDataset } from "../lib/industry-chain-model.mjs";
import { buildMapDataset, buildSummary, buildWordCloud } from "./update-datasets.mjs";

// Export only the same public records the pages can read. A release does not need database credentials.
const api = new URL("/api/v1/", process.argv[2] || process.env.JAVA_API_BASE_URL || "http://localhost:8080");
async function read(endpoint) {
  const response = await fetch(new URL(endpoint, api), { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(endpoint + " returned HTTP " + response.status);
  return response.json();
}

async function catalog() {
  const page = (n) => read("news/page?pageSize=60&page=" + n);
  const first = await page(1);
  const articles = [...first.content];
  for (let n = 2; n <= first.totalPages; n++) {
    const batch = await page(n);
    assert.equal(batch.totalElements, first.totalElements, "News changed during export. Retry after collection finishes.");
    assert.equal(batch.page, n);
    articles.push(...batch.content);
  }
  assert.equal(articles.length, first.totalElements);
  assert.equal(new Set(articles.map(a => a.id)).size, articles.length);
  return articles;
}

const articles = await catalog();
const [sources, register, snapshot] = await Promise.all([
  read("sources"), read("sources/register"), read("datasets/knowledge-graph"),
]);
assert.ok(articles.length && sources.length && snapshot.schemaVersion === "research-v1", "Expected a populated public research site.");
const articlesById = new Map(articles.map(a => [a.id, a]));
const sourceIds = new Set(sources.map(source => source.id));
for (const article of articles) assert.ok(sourceIds.has(article.sourceId), "Unknown source for " + article.id);
for (const [id, record] of Object.entries(snapshot.articleIndex)) {
  const article = articlesById.get(id);
  assert.ok(article && record.title === article.title && record.publishedAt === article.publishedAt, "Graph evidence changed for " + id);
}
assert.deepEqual(await catalog(), articles, "Catalog changed. Retry after collection finishes.");
assert.equal((await read("datasets/knowledge-graph")).revision, snapshot.revision, "Graph changed during export.");
const { entities, edges, regionScopes, taxonomy, views } = snapshot;
const graph = { entities, edges, regionScopes, taxonomy, views };
const summary = buildSummary(articles, sources, graph);
const datasets = {
  articles, sources, logs: register.logs, summary,
  "word-cloud": buildWordCloud(articles),
  map: buildMapDataset(articles, graph),
  "knowledge-graph": graph,
  "industry-chain": buildIndustryChainDataset([...articles].sort((a, b) => a.id.localeCompare(b.id))),
};
const target = new URL("../datasets/generated/", import.meta.url);
await mkdir(target, { recursive: true });
for (const [name, value] of Object.entries(datasets)) {
  await writeFile(new URL(name + ".json", target), JSON.stringify(value, null, 2) + "\n");
}
console.log(summary);
