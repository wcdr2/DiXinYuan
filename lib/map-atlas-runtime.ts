import "server-only";
import { createHash } from "node:crypto";
import { getRuntimeArticlePage, getRuntimeGraphDataset, getRuntimeMapDataset } from "@/lib/backend-data";
import { dateInTaipei, keywordIdentity } from "@/lib/news-insights";
import { getArticleRouteSegment } from "@/lib/site";

async function readRegionalNews(onArchive: () => void) {
  const filters = { guangxi: "only", sort: "latest", pageSize: 60 } as const;
  const first = await getRuntimeArticlePage(filters, false, onArchive);
  const articles = [...first.content];
  for (let page = 2; page <= first.totalPages; page++) {
    const next = await getRuntimeArticlePage({ ...filters, page }, false, onArchive);
    if (next.page !== page || next.totalElements !== first.totalElements) return null;
    articles.push(...next.content);
  }
  // A crawl can move the page boundary between requests. Retry the whole set on the next poll.
  const uniqueIds = new Set(articles.map(article => article.id));
  return articles.length === first.totalElements && uniqueIds.size === articles.length ? articles : null;
}

async function buildAtlas() {
  let archived = false;
  const onArchive = () => { archived = true; };
  const [articles, graph, map] = await Promise.all([
    readRegionalNews(onArchive),
    getRuntimeGraphDataset(),
    getRuntimeMapDataset(onArchive),
  ]);
  if (!articles) {
    throw new Error("News pagination changed during atlas refresh");
  }
  const regions = map.regions.map(({ id, name, nameEn, summary, summaryEn }) => ({ id, name, nameEn, summary, summaryEn }));
  const labels = new Map<string, string>();
  const rows = articles.map(article => {
    const words = new Set<string>();
    for (const term of article.keywords) {
      const { id, label } = keywordIdentity(term);
      if (!id) continue;
      words.add(id);
      if (!labels.has(id)) labels.set(id, label);
    }
    const matches = regions.filter(region => article.regionTags.includes(region.name));
    return {
      id: article.id,
      title: article.title,
      date: dateInTaipei(article.publishedAt),
      cat: article.category,
      source: article.sourceName,
      segment: getArticleRouteSegment(article),
      evidence: Object.fromEntries(matches.map(region => [region.id, `地区标签 · ${region.name}`])),
      words: [...words],
    };
  });

  const linked = new Set<string>();
  const subjects = new Set<string>();
  const subjectsByCity = Object.fromEntries(regions.map(region => {
    const citySubjects = new Set<string>();
    for (const entity of graph.entities) {
      if (entity.id === region.id) continue;
      if (entity.parentId !== region.id && !entity.regionIds?.includes(region.id)) continue;
      linked.add(entity.id);
      if (entity.elementClass === "subject") {
        citySubjects.add(entity.id);
        subjects.add(entity.id);
      }
    }
    return [region.id, citySubjects.size];
  }));

  const data = {
    date: dateInTaipei(new Date()),
    regions,
    rows,
    wordLabels: Object.fromEntries(labels),
    graph: { linked: linked.size, subjects: subjects.size, subjectsByCity },
  };
  return {
    data,
    archived,
    revision: createHash("sha256").update(JSON.stringify(data)).digest("hex"),
    checkedAt: new Date().toISOString(),
  };
}

export type AtlasSnapshot = Awaited<ReturnType<typeof buildAtlas>>;
export type AtlasData = AtlasSnapshot["data"];
export type AtlasRow = AtlasData["rows"][number];

let latest: AtlasSnapshot | undefined;
let pending: Promise<AtlasSnapshot> | undefined;

// Multiple open maps share one upstream read per polling interval.
export function getMapAtlas(): Promise<AtlasSnapshot> {
  if (latest && Date.now() - Date.parse(latest.checkedAt) < 5000) return Promise.resolve(latest);
  pending ??= buildAtlas().then(snapshot => (latest = snapshot)).finally(() => { pending = undefined; });
  return pending;
}
