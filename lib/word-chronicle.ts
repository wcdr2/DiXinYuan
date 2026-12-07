import { cloudWindow, dateInTaipei, keywordIdentity } from "@/lib/news-insights";
import type { Article, ArticleCategory, Locale } from "@/lib/types";

export type CloudCategory = ArticleCategory | "all";
export const cloudCategories: CloudCategory[] = ["all", "enterprise", "technology", "policy"];
export const chartCategories: ArticleCategory[] = ["policy", "technology", "enterprise"];
export function windowDays(value: unknown) {
  const n = Number(value);
  return n === 7 || n === 90 ? n : 30;
}

type Row = Pick<Article, "id" | "slug" | "title" | "category" | "sourceName" | "isGuangxiRelated"> & {
  day: string;
  terms: string[];
};
export interface ChronicleDataset extends ReturnType<typeof cloudWindow> {
  days: number;
  articles: Row[];
  labels: Record<string, string>;
}

const sourceSections = new Set([
  "latest news",
  "around the industry",
  "magazine",
  "industry perspectives",
  "insight",
  "education & careers",
]);

export function prepareChronicle(articles: Article[], days: number, now: Date): ChronicleDataset {
  const period = cloudWindow(days, now);
  const labels = new Map<string, string>();
  const seen = new Set<string>();
  const rows: Row[] = [];
  for (const article of articles) {
    if (seen.has(article.id)) continue;
    const time = new Date(article.publishedAt);
    if (!Number.isFinite(time.getTime()) || time > now) continue;
    const day = dateInTaipei(time);
    if (day < period.previousFrom || day > period.to) continue;
    seen.add(article.id);
    const terms = new Set<string>();
    for (const raw of article.keywords) {
      const { id, label } = keywordIdentity(raw);
      if (!id || sourceSections.has(id)) continue;
      terms.add(id);
      if (!labels.has(id)) labels.set(id, label);
    }
    const { id, slug, title, category, sourceName, isGuangxiRelated } = article;
    rows.push({ id, slug, title, category, sourceName, isGuangxiRelated, day, terms: [...terms] });
  }
  return { ...period, days, articles: rows, labels: Object.fromEntries(labels) };
}

const englishLabels: Record<string, string> = {
  测绘: "Surveying",
  自然资源: "Natural resources",
  地理信息: "Geoinformation",
  时空: "Spatiotemporal",
  时空智能: "Spatiotemporal intelligence",
  卫星导航: "Satellite navigation",
  低空: "Low altitude",
  低空经济: "Low-altitude economy",
  实景三维: "3D reality mapping",
  空天信息: "Aerospace information",
  空间信息: "Spatial information",
  国土空间: "Territorial space",
  高精度定位: "Precise positioning",
  武汉大学: "Wuhan University",
  大地测量: "Geodesy",
  导航: "Navigation",
  定位: "Positioning",
  三维: "3D",
  自然资源数字化: "Natural resource digitization",
  "remote-sensing": "Remote sensing",
  "digital-twin": "Digital twin",
  "smart-city": "Smart city",
  beidou: "BeiDou",
  geospatial: "Geospatial",
};
export type Topic = { id: string; label: string; count: number; previous: number };

function counts(rows: Row[]) {
  const totals = new Map<string, number>();
  for (const row of rows) for (const id of row.terms) totals.set(id, (totals.get(id) ?? 0) + 1);
  return totals;
}

export function topicSummary(dataset: ChronicleDataset, category: CloudCategory, gx: boolean, locale: Locale) {
  const current: Row[] = [],
    previous: Row[] = [];
  for (const row of dataset.articles) {
    if ((category !== "all" && row.category !== category) || (gx && !row.isGuangxiRelated)) continue;
    (row.day >= dataset.from ? current : previous).push(row);
  }
  const before = counts(previous);
  const topics: Topic[] = [...counts(current)]
    .map(([id, count]) => ({
      id,
      count,
      previous: before.get(id) ?? 0,
      label: locale === "en" && Object.hasOwn(englishLabels, id) ? englishLabels[id] : dataset.labels[id],
    }))
    .sort((a, b) => b.count - a.count || a.id.localeCompare(b.id, "zh-CN"));
  return { current, previousCount: previous.length, topics };
}

export interface ChronicleDay {
  date: string;
  byCategory: Record<ArticleCategory, number>;
  stories: Row[];
}

export function topicDetail(dataset: ChronicleDataset, summary: ReturnType<typeof topicSummary>, term?: string) {
  const start = Date.parse(dataset.from + "T00:00:00Z");
  const calendar: ChronicleDay[] = Array.from({ length: dataset.days }, (_, i) => ({
    date: new Date(start + i * 86400000).toISOString().slice(0, 10),
    byCategory: { enterprise: 0, technology: 0, policy: 0 },
    stories: [],
  }));
  const dates = new Map(calendar.map((d) => [d.date, d]));
  const shared = new Map<string, number>();
  for (const row of summary.current) {
    if (!term || !row.terms.includes(term)) continue;
    const day = dates.get(row.day)!;
    day.stories.push(row);
    day.byCategory[row.category]++;
    for (const id of row.terms) if (id !== term) shared.set(id, (shared.get(id) ?? 0) + 1);
  }
  const peak = calendar.reduce((a, b) => (a.stories.length >= b.stories.length ? a : b));
  const companions = summary.topics
    .filter((t) => shared.has(t.id))
    .map((t) => ({ ...t, shared: shared.get(t.id)! }))
    .sort((a, b) => b.shared - a.shared)
    .slice(0, 3);
  return { calendar, peak, companions };
}
