import relief from "@/datasets/map/guangxi-relief.json";
import type { AtlasData, AtlasRow } from "@/lib/map-atlas-runtime";
import type { Locale, MapMode } from "@/lib/types";

export const cities = relief.cities;
export const mapScale = relief.scale;
export const modes: MapMode[] = ["all", "enterprise", "technology", "policy"];
export const imageDir = "/imagery/spatial-atlas";
export type AtlasSelection = { city: string; mode: MapMode; days: "30" | "90" | "all"; panel: "map" | "archive"; word: string };
export const modeTitle = {
  zh: { all: "综合热度", enterprise: "企业动态", technology: "技术进展", policy: "政策观察" },
  en: { all: "All topics", enterprise: "Enterprise", technology: "Technology", policy: "Policy" },
};
export const shortTitle = {
  zh: { all: "综合", enterprise: "企业", technology: "技术", policy: "政策" },
  en: { all: "All", enterprise: "Business", technology: "Tech", policy: "Policy" },
};

export function readSelection(query: Pick<URLSearchParams, "get">): AtlasSelection {
  const region = query.get("region") ?? "guilin";
  const mode = query.get("mode") as MapMode;
  const days = query.get("days");
  return {
    city: region === "guangxi" || region === "unplaced" || cities.some(c => c.id === region) ? region : "guilin",
    mode: modes.includes(mode) ? mode : "all",
    days: days === "all" || days === "30" ? days : "90",
    panel: query.get("panel") === "archive" ? "archive" : "map",
    word: query.get("keyword") || "",
  };
}

export function selectionHref(locale: Locale, selection: AtlasSelection) {
  const params = new URLSearchParams({ region: selection.city });
  if (selection.mode !== "all") params.set("mode", selection.mode);
  if (selection.days !== "90") params.set("days", selection.days);
  if (selection.panel === "archive") params.set("panel", "archive");
  if (selection.word) params.set("keyword", selection.word);
  return `/${locale}/map?${params}`;
}

export function cityName(id: string, locale: Locale) {
  const city = cities.find(c => c.id === id);
  if (city) return locale === "zh" ? city.name : city.en;
  if (id === "unplaced") return locale === "zh" ? "仅定位到全区" : "Region only";
  return locale === "zh" ? "广西" : "Guangxi";
}

export function belongsToCity(article: AtlasRow, city: string) {
  if (city === "guangxi") return true;
  if (city === "unplaced") return !Object.keys(article.evidence).length;
  return Object.hasOwn(article.evidence, city);
}

export function countModes(rows: AtlasRow[]): Record<MapMode, number> {
  const counts = { all: rows.length, enterprise: 0, technology: 0, policy: 0 };
  for (const row of rows) counts[row.cat]++;
  return counts;
}

export function mapStats(data: AtlasData | null, sel: AtlasSelection) {
  const date = data?.date || "";
  const from = date && sel.days !== "all"
    ? new Date(Date.parse(date + "T00:00:00Z") - (Number(sel.days) - 1) * 86400000).toISOString().slice(0, 10) : "";
  const period = (data?.rows ?? []).filter(row => !from || (row.date >= from && row.date <= date));
  const topic = period.filter(row => sel.mode === "all" || row.cat === sel.mode);
  const counts: Record<string, number> = Object.fromEntries(cities.map(c => [c.id, 0]));
  let unplaced = 0;
  for (const row of topic) {
    const cityIds = Object.keys(row.evidence);
    if (!cityIds.length) unplaced++;
    for (const id of cityIds) counts[id]++;
  }
  const local = period.filter(row => belongsToCity(row, sel.city));
  const articles = local.filter(row => sel.mode === "all" || row.cat === sel.mode);
  const terms = new Map<string, number>();
  for (const row of articles) for (const word of row.words) terms.set(word, (terms.get(word) ?? 0) + 1);
  const words = [...terms].sort(([a, na], [b, nb]) => nb - na || a.localeCompare(b, "zh")).slice(0, 6);
  const shown = sel.word ? articles.filter(row => row.words.includes(sel.word)) : articles;
  return { from, date, period, total: topic.length, unplaced, counts, categories: countModes(local), articles, words, shown };
}

export function cityPhoto(city: string, wide = false) {
  const base = cities.some(c => c.id === city) ? city + "-ref" : "reference-mountains";
  return imageDir + "/" + base + (wide ? "-wide" : "") + ".webp";
}
