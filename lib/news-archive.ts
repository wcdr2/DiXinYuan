import type { ArticleFilters } from "@/lib/data";
import { keywordIdentity, validDate } from "@/lib/news-insights";
import { categoryOrder, getSourceAccessUrls } from "@/lib/site";
import type { Article, ArticleCategory, Locale } from "@/lib/types";

type RawFilters = Record<string, string | string[] | undefined>;

export function parseNewsFilters(raw: RawFilters): ArticleFilters {
  const first = (key: string) => (Array.isArray(raw[key]) ? raw[key][0] : raw[key])?.trim();
  const category = first("category") as ArticleCategory;
  const size = Number(first("pageSize"));
  const language = first("language");
  return {
    query: first("query"), keyword: first("keyword"),
    category: categoryOrder.includes(category) ? category : "all",
    source: first("source") || "all", region: first("region") || "all",
    language: language === "zh" || language === "en" ? language : "all",
    from: validDate(first("from")), to: validDate(first("to")),
    guangxi: first("guangxi") === "only" ? "only" : "all",
    sort: first("sort") === "oldest" ? "oldest" : "latest",
    page: Math.max(1, Number.parseInt(first("page") || "1", 10) || 1),
    pageSize: [12, 24, 60].includes(size) ? size : 24,
  };
}

export function newsParams(filters: ArticleFilters) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (!value || (value === "all" && key !== "query" && key !== "keyword")
      || (key === "page" && value === 1) || (key === "pageSize" && value === 24)
      || (key === "sort" && value === "latest")) continue;
    params.set(key, String(value));
  }
  return params;
}

export function newsHref(locale: Locale, filters: ArticleFilters = {}, overrides: Partial<ArticleFilters> = {}) {
  const params = newsParams({ ...filters, ...overrides });
  return `/${locale}/news${params.size ? "?" + params : ""}`;
}

const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Shanghai", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
export function newsTime(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? clock.format(date) : "—";
}

export function newsDate(locale: Locale, value: string, year = true) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "—";
  return date.toLocaleDateString(locale === "zh" ? "zh-CN" : "en-GB", {
    timeZone: "Asia/Shanghai", year: year ? "numeric" : undefined, month: "long", day: "numeric",
  });
}

export function newsSources(article: Article) {
  const { primaryUrl, backupUrl, usedMirror } = getSourceAccessUrls(article.originalUrl, article.sourceUrl);
  const safeUrl = (url: string) => {
    try { const parsed = new URL(url); return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : ""; }
    catch { return ""; }
  };
  const original = safeUrl(article.originalUrl);
  const site = safeUrl(article.sourceUrl);
  return { original, site: site !== original ? site : "", archive: usedMirror && primaryUrl && original ? backupUrl : "" };
}

export function articleTopics(article: Article) {
  return [...new Map(article.keywords.filter(Boolean).map(term => {
    const { id } = keywordIdentity(term);
    return [id, { id, label: term }];
  })).values()];
}

export function newsExcerpt(summary: string) {
  // Some public notices start midway through a list of addressees before the body.
  return summary.trim().replace(/^[^。！？：:]{1,150}(?:局、|委、)[^。！？：:]{0,120}(?:局|委|厅|办)[：:]\s*(?=为|根据|按照)/u, "");
}
