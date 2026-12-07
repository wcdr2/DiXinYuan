import "server-only";
import { createHash } from "node:crypto";
import whitelist from "@/datasets/config/entity-whitelist.json";
import { getArticles, getLogs, getSources, getSummaryMetrics } from "./data";
import { featuredSources, safeWebUrl, sourceDomain, statusCode, type DirectoryFilters, type Detail, type Headline,
  type Origin, type Overview, type RegisteredEntity, type RegisteredSource, type RegisterLog, type Run } from "./source-register";
import type { ArticlePage, Source } from "./types";

const entities: RegisteredEntity[] = whitelist.entities;
const entityById = new Map(entities.map(e => [e.id,e]));
const base = process.env.JAVA_API_BASE_URL?.replace(/\/+$/, "");
interface Index { sources:RegisteredSource[]; logs:RegisterLog[]; run:Run|null; checkedAt:string }
interface Catalog extends Index { origin:Origin; legacy:boolean }

function sourceEntry(s: Source): RegisteredSource {
  const r = s.crawlRule;
  return {id:s.id,name:s.name,type:s.type,trustLevel:s.trustLevel,whitelistEntityId:s.whitelistEntityId,siteUrl:s.siteUrl,
    entry:[r.entryUrl,r.apiUrl,...r.feedUrls || [],...r.fallbackEntryUrls || []].map(safeWebUrl).find(Boolean) || ""};
}
function snapshot(): Catalog {
  const logs = getLogs(), stamp = getSummaryMetrics().latestUpdateAt;
  return { sources:getSources().filter(s=>s.isActive && s.whitelistEntityId).map(sourceEntry), logs, checkedAt:stamp,
    origin:"snapshot",legacy:false,run:logs.length?{id:"snapshot",status:"snapshot",startedAt:"",finishedAt:stamp}:null };
}
async function read<T>(path:string, allowMissing=false):Promise<T|null> {
  const res = await fetch(base + "/api/v1" + path,{cache:"no-store",signal:AbortSignal.timeout(8000)});
  if (allowMissing && res.status===404) return null;
  if (!res.ok) throw new Error("Source register upstream unavailable");
  return res.json() as Promise<T>;
}
// A running backend can be upgraded independently of the web frontend.
async function loadIndex(): Promise<Catalog> {
  if (!base || process.env.DISABLE_BACKEND_FETCH === "1") return snapshot();
  const index = await read<Index>("/sources/register", true);
  if (index) return {...index,origin:"live",legacy:false};
  const [sources,logs] = await Promise.all([read<Source[]>("/sources"),read<RegisterLog[]>("/logs/latest")]);
  if (!sources || !logs) throw new Error("Incomplete source register");
  const id = "legacy-" + createHash("sha256").update(JSON.stringify(logs)).digest("hex").slice(0,24);
  const latest = logs.map(l=>l.startedAt || "").sort().at(-1) || "";
  return {sources:sources.map(sourceEntry),logs,checkedAt:new Date().toISOString(),origin:"live",legacy:true,
    run:logs.length?{id,status:"",startedAt:latest,finishedAt:""}:null};
}
let cache: { until:number; data:Catalog } | undefined;
let pending:Promise<Catalog> | undefined;
const recentRuns = new Map<string,RegisterLog[]>();
async function catalog():Promise<Catalog> {
  if (cache && cache.until>Date.now()) return cache.data;
  pending ??= loadIndex().catch(()=>snapshot()).then(data=>{
    cache={until:Date.now()+10000,data};
    if (data.run) {
      recentRuns.set(data.run.id,data.logs);
      if (recentRuns.size>12) recentRuns.delete(recentRuns.keys().next().value!);
    }
    return data;
  }).finally(()=>{pending=undefined});
  return pending;
}
async function logsFor(c:Catalog,id:string):Promise<RegisterLog[]> {
  if (!id || id===c.run?.id) return c.logs;
  const previous = recentRuns.get(id);
  if (previous) return previous;
  if (c.origin==="live" && /^\d+$/.test(id)) return await read<RegisterLog[]>("/sources/register/runs/"+id) || [];
  throw new Error("Run expired");
}
function region(e?:RegisteredEntity) {
  const country=e?.country?.trim().toLowerCase();
  if (!country || ["—","-","未知","未标明"].includes(country)) return "unknown";
  return ["中国","china"].includes(country)?"cn":"other";
}
function matches(q:string,parts:(string|undefined)[]) {
  const norm=(s:string)=>s.normalize("NFKC").trim().toLowerCase();
  return !q || norm(parts.join(" ")).includes(norm(q));
}
function page<T>(rows:T[],number:number,size:number) {
  const pages=Math.max(1,Math.ceil(rows.length/size));
  const current=Math.min(pages,Math.max(1,number));
  return {items:rows.slice((current-1)*size,current*size),total:rows.length,page:current,pages};
}
function sourcesPage(c:Catalog,f:DirectoryFilters,size:number) {
  const rank=(s:RegisteredSource)=>{const i=featuredSources.indexOf(s.id);return i<0?featuredSources.length:i};
  const rows=c.sources.filter(s=>{
    const e=entityById.get(s.whitelistEntityId || "");
    return (f.type==="all" || f.type===s.type) && (f.region==="all" || region(e)===f.region)
      && matches(f.q,[s.name,sourceDomain(s.siteUrl),...(e?.aliases || [])]);
  }).sort((a,b)=>rank(a)-rank(b));
  return page(rows,f.page,size);
}
export async function registerOverview(filters:DirectoryFilters):Promise<Overview> {
  const c=await catalog();
  const excerpt=[c.logs.find(l=>l.sourceId==="gx-dnr"),c.logs.find(l=>statusCode(l)==="failed"),...c.logs];
  const seen=new Set<string>();
  const logs=excerpt.filter((l):l is RegisterLog=>{
    if (!l || seen.has(l.sourceId)) return false;
    seen.add(l.sourceId);return true;
  }).slice(0,3);
  const sourceRegions=c.sources.map(s=>region(entityById.get(s.whitelistEntityId || "")));
  return {origin:c.origin,checkedAt:c.checkedAt,run:c.run,logCount:c.logs.length,logs,sources:sourcesPage(c,filters,6),
    counts:{entities:entities.length,entitiesCN:entities.filter(e=>region(e)==="cn").length,missing:entities.filter(e=>region(e)==="unknown").length,
      sources:c.sources.length,sourcesCN:sourceRegions.filter(r=>r==="cn").length,sourcesMissing:sourceRegions.filter(r=>r==="unknown").length}};
}
export async function registerForAssistant() {
  const {sources, logs, run, origin, checkedAt} = await catalog();
  return {sources, logs, run, origin, checkedAt, localSources: sources.filter(source =>
    /广西|guangxi/i.test(entityById.get(source.whitelistEntityId || "")?.region || ""))};
}
async function sourceHeadlines(c:Catalog,s:RegisteredSource):Promise<{total:number|null;items:Headline[]}> {
  if(c.origin==="snapshot"){
    const unique=c.sources.filter(x=>x.name===s.name).length===1;
    const items=getArticles().filter(a=>a.sourceId?a.sourceId===s.id:unique && a.sourceName===s.name);
    return {total:items.length,items:items.slice(0,3).map(({id,slug,title,publishedAt,originalUrl})=>({id,slug,title,publishedAt,originalUrl}))};
  }
  if(!c.legacy){
    const data=await read<{total:number;items:Headline[]}>("/sources/register/"+encodeURIComponent(s.id)+"/headlines");
    if(!data) throw new Error("Missing headlines");
    return data;
  }
  if (c.sources.filter(x=>x.name===s.name).length!==1) return {total:null,items:[]};
  const data=await read<ArticlePage>("/news/page?"+new URLSearchParams({source:s.name,page:"1",pageSize:"3"}));
  if (!data) throw new Error("Missing news page");
  return {total:data.totalElements,items:data.content.map(({id,slug,title,publishedAt,originalUrl})=>({id,slug,title,publishedAt,originalUrl}))};
}
export async function registerDetail(params:URLSearchParams,f:DirectoryFilters):Promise<Detail|null> {
  const c=params.get("origin")==="snapshot"?snapshot():await catalog();
  if (params.get("origin")==="live" && c.origin!=="live") throw new Error("Live catalog unavailable");
  const view=params.get("view"),id=params.get("id"),run=params.get("run") || "";
  if(view==="sources") return {view,list:sourcesPage(c,f,8)};
  if(view==="entities"){
    const rows=entities.filter(e=>(f.region==="all" || region(e)===f.region) && matches(f.q,[e.name,e.region,e.country,...e.aliases]));
    return {view,list:page(rows,f.page,8)};
  }
  if(view==="entity"){
    const entity=entityById.get(id || "");
    return entity?{view,entity,sources:c.sources.filter(s=>s.whitelistEntityId===id)}:null;
  }
  const logs=await logsFor(c,run);
  if(view==="logs") {
    const status=params.get("status");
    return {view,statuses:[...new Set(logs.map(statusCode))],list:page(logs.filter(l=>(!status || status==="all" || statusCode(l)===status) && matches(f.q,[l.sourceName])),f.page,8)};
  }
  const source=c.sources.find(s=>s.id===id),log=logs.find(l=>l.sourceId===id);
  if(view==="log") return log?{view,log,source:source||null}:null;
  if(view==="source" && source) return {view,source,entity:entityById.get(source.whitelistEntityId || "") || null,
    log:log || null,...await sourceHeadlines(c,source)};
  return null;
}
