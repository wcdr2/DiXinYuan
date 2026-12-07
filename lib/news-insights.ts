import aliases from "@/datasets/config/keyword-aliases.json";
import type { Article, ArticleCategory, GraphDataset, Locale, WordCloudItem } from "@/lib/types";

const aliasIndex = new Map(aliases.flatMap(entry => [entry.id, ...entry.aliases].map(key => [key, entry] as const)));
const taipeiDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit",
});

export function keywordIdentity(term: string) {
  const normalized = term.trim().toLowerCase().replace(/\s+/g, " ");
  const match = aliasIndex.get(normalized);
  return match ? { id: match.id, label: match.label } : { id: normalized, label: term.trim() };
}

export function keywordAliases(term: string): string[] {
  const { id } = keywordIdentity(term);
  return aliasIndex.get(id)?.aliases ?? [id];
}

export function dateInTaipei(value: string | Date): string {
  const date = new Date(value);
  return Number.isFinite(date.getTime())
    ? taipeiDay.format(date)
    : "";
}

export function validDate(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value ? value : undefined;
}

export function cloudWindow(days: number, now = new Date()) {
  const to = dateInTaipei(now);
  const end = new Date(`${to}T00:00:00Z`).getTime();
  const day = 86400000;
  return { from: new Date(end - (days - 1) * day).toISOString().slice(0, 10), to,
    previousFrom: new Date(end - (2 * days - 1) * day).toISOString().slice(0, 10),
    previousTo: new Date(end - days * day).toISOString().slice(0, 10) };
}

export function buildWordCloud(articles: Article[], days = 30, now = new Date()) {
  const window = cloudWindow(days, now);
  const inRange = (article: Article, from: string, to: string) => {
    const date = dateInTaipei(article.publishedAt);
    return date >= from && date <= to && new Date(article.publishedAt).getTime() <= now.getTime();
  };
  const current = articles.filter((a) => inRange(a, window.from, window.to));
  const previous = articles.filter((a) => inRange(a, window.previousFrom, window.previousTo));
  const categories: (ArticleCategory | "all")[] = ["all", "enterprise", "technology", "policy"];
  const groups = categories.map((category) => {
    const count = (pool: Article[]) => {
      const terms = new Map<string, { label: string; ids: Set<string> }>();
      for (const article of pool.filter((a) => category === "all" || a.category === category)) {
        for (const term of article.keywords) {
          const key = keywordIdentity(term);
          if (!key.id) continue;
          const entry = terms.get(key.id) ?? { label: key.label, ids: new Set<string>() };
          entry.ids.add(article.id); terms.set(key.id, entry);
        }
      }
      return terms;
    };
    const before = count(previous);
    const items: WordCloudItem[] = [...count(current)].map(([keywordId, entry]) => ({
      term: entry.label, keywordId, weight: entry.ids.size, articleCount: entry.ids.size,
      previousCount: before.get(keywordId)?.ids.size ?? 0, category, period: `${days}d` as WordCloudItem["period"],
      from: window.from, to: window.to,
    })).sort((a, b) => b.articleCount - a.articleCount || a.term.localeCompare(b.term));
    return { category, items, sampleCount: current.filter((a) => category === "all" || a.category === category).length };
  });
  return { ...window, days, groups, sampleCount: current.length };
}

export function wordNewsHref(locale: Locale, item: WordCloudItem) {
  const params = new URLSearchParams({ keyword: item.keywordId ?? keywordIdentity(item.term).id });
  if (item.category !== "all") params.set("category", item.category);
  if (item.from) params.set("from", item.from);
  if (item.to) params.set("to", item.to);
  return `/${locale}/news?${params}`;
}

export function homeStorySignal(article: Article) {
  const title = article.title;
  const routine = /规划核验|批前公示|规划更改|科研成果填报|保密警示|值班|放假通知|招聘|采购意向|询价结果|审核结果公示|验收公示/.test(title);
  const industry = /地理信息|测绘|遥感|北斗|卫星|时空|数字孪生|低空|空间数据|实景三维|地理空间|人工智能|智慧城市|geospatial|satellite|digital twin|lidar|spatial data|\bgis\b/i.test(title);
  const impact = /行动|意见|规划|标准|条例|实施方案|发布|突破|投产|融资|战略|launch|standard|investment|strategic/i.test(title);
  return { routine, industry, impact };
}

export function selectHomeStories(articles: Article[], now = new Date()) {
  const used = new Set<string>();
  const window = cloudWindow(30, now);
  const eligible = articles.filter((a) => a.title.trim() !== a.sourceName.trim()
    && !/^[\d\s年月日./-]+$/.test(a.title.trim()) && a.title.trim().length >= 6
    && !/官方网站|欢迎访问|welcome to.*official/i.test(a.title)
    && dateInTaipei(a.publishedAt) >= window.from && new Date(a.publishedAt).getTime() <= now.getTime())
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt) || a.id.localeCompare(b.id));
  const pick = (pool: Article[], count: number) => {
    const chosen: Article[] = [];
    const sources = new Map<string, number>();
    for (const article of pool) {
      const key = article.title.toLowerCase().replace(/\s+/g, "");
      if (used.has(key) || (sources.get(article.sourceName) ?? 0) >= 2) continue;
      used.add(key); sources.set(article.sourceName, (sources.get(article.sourceName) ?? 0) + 1);
      chosen.push(article); if (chosen.length >= count) break;
    }
    return chosen;
  };
  const score = (a: Article) => {
    const signal = homeStorySignal(a);
    const age = (now.getTime() - Date.parse(a.publishedAt)) / 86400000;
    return (signal.industry ? 24 : 0) + (signal.impact ? 12 : 0) + (a.isGuangxiRelated ? 18 : 0)
      + Math.max(0, 20 - age) - (signal.routine ? 80 : 0) - (/培训|宣贯/.test(a.title) ? 16 : 0);
  };
  const focus = eligible.filter((a) => homeStorySignal(a).industry && !homeStorySignal(a).routine)
    .sort((a,b) => score(b) - score(a) || Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  const featured = pick(focus, 3);
  const latest = pick(eligible, 5);
  const categories = (["enterprise", "technology", "policy"] as const)
    .map((category) => ({ category, recentCount: eligible.filter((a) => a.category === category).length,
      items: pick(eligible.filter((a) => a.category === category), 4) }));
  return { featured, latest, categories, from: window.from, to: window.to };
}

/** Resolve only explicit associations; missing historical IDs never count as evidence. */
export function selectHomeGraphEvidence(graph: GraphDataset, articles: Article[]) {
  const lookup = new Map(articles.map(a => [a.id, a]));
  const inverse = new Map<string, string[]>();
  for (const article of articles) for (const id of article.entityIds ?? []) {
    inverse.set(id, [...(inverse.get(id) ?? []), article.id]);
  }
  const names = new Set<string>();
  return graph.entities.filter(entity => entity.type !== "region" && entity.id !== "guangxi").map(entity => {
    const ids = new Set([...entity.relatedArticleIds, ...(inverse.get(entity.id) ?? []),
      ...(entity.sourceRefs ?? []).filter(ref => ref.kind === "article" && ref.articleId).map(ref => ref.articleId!)]);
    const evidence = [...ids].map(id => lookup.get(id)).filter((a): a is Article => Boolean(a))
      .sort((a,b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
    const region = (entity.regionIds ?? []).find(id => graph.regionScopes?.some(s => s.id === id && s.spatialScope === "city"));
    return { entity, evidence, region };
  }).filter(item => item.evidence.length > 0)
    .sort((a,b) => b.evidence.length - a.evidence.length || a.entity.name.localeCompare(b.entity.name))
    .filter(item => { if (names.has(item.entity.name)) return false; names.add(item.entity.name); return true; }).slice(0, 4);
}
