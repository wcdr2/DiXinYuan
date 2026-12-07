import type { Article, CrawlLog, Source, SourceType } from "./types";

export type RegisteredSource = Pick<Source, "id" | "name" | "type" | "siteUrl" | "trustLevel" | "whitelistEntityId"> & { entry: string };
export interface RegisteredEntity {
  id: string; name: string; aliases: string[]; country: string; region: string;
  category: string; evidenceUrl: string; verifiedAt: string;
}
export type RegisterLog = CrawlLog & { statusCode?: string; reasonCode?: string };
export type Headline = Pick<Article, "id" | "slug" | "title" | "publishedAt" | "originalUrl">;
export interface RegisterPage<T> { items: T[]; page: number; pages: number; total: number }
export interface Run { id: string; startedAt: string; finishedAt: string; status: string }
export interface DirectoryFilters { q: string; type: string; region: string; page: number }
export type Origin = "live" | "snapshot";
export interface Overview {
  origin: Origin; checkedAt: string; run: Run | null; logCount: number;
  counts: { entities: number; entitiesCN: number; missing: number; sources: number; sourcesCN: number; sourcesMissing: number };
  sources: RegisterPage<RegisteredSource>; logs: RegisterLog[];
}
export type View = "source" | "entity" | "log" | "sources" | "entities" | "logs" | "legend";
export type Detail =
  | { view:"source"; source:RegisteredSource; entity:RegisteredEntity | null; total:number | null; items:Headline[]; log:RegisterLog | null }
  | { view:"entity"; entity:RegisteredEntity; sources:RegisteredSource[] }
  | { view:"log"; log:RegisterLog; source:RegisteredSource | null }
  | { view:"sources"; list:RegisterPage<RegisteredSource> }
  | { view:"entities"; list:RegisterPage<RegisteredEntity> }
  | { view:"logs"; list:RegisterPage<RegisterLog>; statuses:string[] };

export const sourceTypes: SourceType[] = ["government","association","research","university","enterprise","international"];
export const featuredSources = ["gx-dnr","cagis","aircas","whu","supermap","ogc"];
export function directoryFilters(params: URLSearchParams): DirectoryFilters {
  return { q:(params.get("q") || "").slice(0,160), type:params.get("type") || "all",
    region:params.get("region") || "all", page:Math.max(1, Math.floor(Number(params.get("page"))) || 1) };
}
export function filterParams(f: DirectoryFilters) {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.type !== "all") p.set("type", f.type);
  if (f.region !== "all") p.set("region", f.region);
  if (f.page > 1) p.set("page", String(f.page));
  return p;
}
export function safeWebUrl(value?: string) {
  try { const url = new URL(value || ""); return ["http:","https:"].includes(url.protocol) ? url.href : ""; }
  catch { return ""; }
}
export function sourceDomain(value: string) {
  try { return new URL(value).hostname.replace(/^www\./,""); } catch { return ""; }
}
export function statusCode(log: RegisterLog) {
  const codes: Record<string,string> = {"已抓取":"fetched","已跳过":"skipped","失败":"failed","运行中":"running","种子数据":"seeded"};
  return log.statusCode || codes[log.status] || log.status;
}
export function shortDate(value?: string, includeTime = false) {
  if (!value || !Number.isFinite(Date.parse(value))) return "—";
  return new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Shanghai",year:"numeric",month:"2-digit",day:"2-digit",
    ...(includeTime ? {hour:"2-digit", minute:"2-digit",hourCycle:"h23" as const} : {})}).format(new Date(value)).replaceAll("-",".");
}
