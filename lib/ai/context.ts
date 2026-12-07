import "server-only";
import aliases from "@/datasets/config/keyword-aliases.json";
import { getRuntimeArticleBySlug, getRuntimeArticlePage, getRuntimeChronicle } from "@/lib/backend-data";
import { getGraphSnapshot } from "@/lib/knowledge-graph-runtime";
import { getMapAtlas } from "@/lib/map-atlas-runtime";
import { cities, cityName, mapStats, readSelection, selectionHref } from "@/lib/map-atlas";
import { newsExcerpt, newsHref, parseNewsFilters } from "@/lib/news-archive";
import { cloudWindow, dateInTaipei } from "@/lib/news-insights";
import { getArticleHref, sourceTypeLabels, withLocale } from "@/lib/site";
import { featuredSources, shortDate, sourceTypes } from "@/lib/source-register";
import { registerForAssistant } from "@/lib/source-register-runtime";
import { topicSummary, windowDays } from "@/lib/word-chronicle";
import type { Article, Locale } from "@/lib/types";
import { questions, type Scenario } from "./scenarios";
import { getSiteFacts } from "./site-facts";
import type { AIChatRequestBody, AnswerMeta, ReferenceItem, Topic } from "./types";

export interface ChatContext {
  references: ReferenceItem[];
  meta: AnswerMeta;
  summary: string;
  direct: boolean;
}
const text = (locale: Locale, zh: string, en: string) => locale === "zh" ? zh : en;
function inferTopic(q: string): Topic {
  if (/采集|抓取|日志|crawl|collection log|last run/i.test(q)) return "logs";
  if (/本地.{0,8}(来源|机构)|广西.{0,8}来源|local sources|sources.{0,25}guangxi/i.test(q)) return "local";
  if (/来源|出处|数据来自|source|publisher|data come from/i.test(q)) return "sources";
  if (/词云|高频词|热词|word cloud|top terms/i.test(q)) return "words";
  if (/图谱|关联.{0,5}报道|主体|graph|entit(y|ies)/i.test(q)) return "graph";
  if (/地图|城市|city|cities|map\b/i.test(q)) return "cities";
  if (/企业|business|compan(y|ies)|corporate/i.test(q)) return "business";
  return "search";
}
function articleRef(locale: Locale, article: Article): ReferenceItem {
  return { id:"article:" + article.id, type:"article", href:getArticleHref(locale, article), icon:0, label:article.title,
    detail: dateInTaipei(article.publishedAt) + " · " + article.sourceName + " · " + newsExcerpt(article.summary).slice(0,180) };
}
function searchTerms(q: string) {
  const parts = Array.from(new Intl.Segmenter("zh", {granularity:"word"}).segment(q), p => p.isWordLike ? p.segment : "");
  const stop = /^(哪些|这个|这篇|如何|请问|介绍|一下|新闻|报道|近期|最近|关于|有什么|相关|什么|可以|有哪些|最新|方面|the|from|with|what|about|which|that|please|tell|news|recent|this|does|have|are|how|and|for)$/i;
  const known = aliases.flatMap(entry => entry.aliases.filter(alias => q.toLowerCase().includes(alias)));
  return [...new Set([...known, ...parts.filter(p => p.length >= 2 && !stop.test(p)).sort((a,b) => b.length-a.length)])].slice(0,4);
}
export async function buildChatContext(input: AIChatRequestBody): Promise<ChatContext> {
  const facts = await getSiteFacts(input);
  if (facts) return facts;
  const {locale,messages,pathname,search}=input;
  const t = (zh: string, en: string) => text(locale,zh,en);
  const q = messages.at(-1)!.content;
  const preset = (Object.keys(questions) as Scenario[]).find(k => questions[k].some(v => v === q));
  let topic = preset ?? inferTopic(q);
  const params = new URLSearchParams(search);
  const prior = messages.filter(m => m.role === "user").at(-2)?.content ?? "";
  const follows = /^(那|它|这些|这些来源|这几|其中|还有|第一|第二|第三|具体|上面|为什么|why|what about|which of|tell me more|what else|how about)/i.test(q);
  const page = pathname.replace(/^\/(zh|en)(?=\/|$)/, "");
  if (!preset && page.startsWith("/news/") && /这篇|本文|这条|this (article|story|report)/i.test(q)) topic="search";
  const city = cities.find(c => q.includes(c.name.replace(/市$/, "")) || q.toLowerCase().includes(c.en.toLowerCase()));
  if (topic === "search" && follows && prior) topic = inferTopic(prior);
  if (city && (topic === "cities" || (topic === "search" && /线索|地图|报道|trace/i.test(q)))) topic = "city";
  if (topic === "search" && /这(里|个页面)|本页|this (page|view)/i.test(q)) {
    topic = ({"/sources":"sources","/map":"cities","/knowledge-graph":"graph","/word-cloud":"words"} as Record<string,Topic>)[page] ?? topic;
  }
  let direct = !!preset;
  let summary = "";
  let references: ReferenceItem[] = [];
  const meta: AnswerMeta = {topic, contextHitCount:0, asOf:new Date().toISOString(), dataset:""};
  const link = (path: string) => withLocale(locale,path);
  if (topic === "sources" || topic === "local" || topic === "logs") {
    const catalog = await registerForAssistant();
    meta.dataset = catalog.origin === "live" ? t("运行中来源目录","Live source register") : t("归档来源目录","Archived source register");
    meta.asOf = catalog.checkedAt || meta.asOf;
    if (topic === "logs") {
      const run = catalog.run;
      summary = run ? t(`最近一次记录含 ${catalog.logs.length} 条来源日志。开始时间 ${shortDate(run.startedAt,true)}，结束时间 ${shortDate(run.finishedAt,true)}（UTC+8）。`,
        `The latest run contains ${catalog.logs.length} source logs. Start: ${shortDate(run.startedAt,true)}. Finish: ${shortDate(run.finishedAt,true)} (UTC+8).`)
        : t("目录暂未提供采集任务记录。","No collection run is recorded in this register.");
      meta.revision = run?.id;
      references = catalog.logs.slice(0,4).map(log => ({id:"log:"+(run?.id ?? "")+":"+log.sourceId,type:"collection",label:log.sourceName,
        detail:t(`${log.status} · 新增 ${log.publishedCount} 篇`,`${log.status} · ${log.publishedCount} published`),icon:13,href:link("/sources#logs")}));
    } else {
      const pool = topic === "local" ? catalog.localSources : catalog.sources;
      const picked = sourceTypes.flatMap(type => {
        const group = pool.filter(s => s.type === type);
        const first = group.find(s => featuredSources.includes(s.id)) ?? group[0];
        return first ? [first] : [];
      });
      const named = pool.filter(s => q.includes(s.name));
      const selection = named.length ? named : picked;
      summary = topic === "local"
        ? t(`来源目录中有 ${pool.length} 个来源的关联机构登记在广西。以下按机构类型选取代表，可打开目录核对。`,
          `${pool.length} publishers are linked to institutions registered in Guangxi. Explore a representative of each available type.`)
        : t(`本站来源目录收录 ${pool.length} 个来源，覆盖 ${picked.length} 类机构。点击代表机构，可核对其采集入口和原始网站。`,
          `The register lists ${pool.length} publishers across ${picked.length} institution types. Open a representative to verify its collection entry and original website.`);
      references = selection.slice(0,6).map(s => ({id:"source:"+s.id,type:"source",label:sourceTypeLabels[locale][s.type],detail:s.name,
        href:link("/sources?" + new URLSearchParams({q:s.name,type:s.type}) + "#directory"),icon:6+sourceTypes.indexOf(s.type)}));
    }
  } else if (topic === "cities" || topic === "city") {
    const atlas = await getMapAtlas();
    const activeCity = city?.id ?? (topic === "city" ? "guilin" : "guangxi");
    const sel = readSelection(page === "/map" && !preset ? params : new URLSearchParams({days:"all",region:activeCity}));
    if (city || preset) sel.city = activeCity;
    const requested = q.match(/(30|90)\s*(?:天|day)/i)?.[1];
    if (requested) sel.days = requested === "30" ? "30" : "90";
    const stats = mapStats(atlas.data,sel);
    const ranked = cities.filter(c => sel.city === "guangxi" || c.id === sel.city).sort((a,b) => stats.counts[b.id]-stats.counts[a.id]);
    meta.dataset=atlas.archived ? t("地图快照 · 含归档数据","Map snapshot · includes archive") : t("专题地图快照","Map snapshot");
    meta.revision=atlas.revision; meta.asOf=atlas.checkedAt;
    meta.resultsHref = selectionHref(locale,sel);
    const period = sel.days === "all" ? t("全部时段","All dates") : stats.from+" — "+stats.date;
    summary = t(`${period}，按地图中有城市定位依据的报道数统计。每篇在同一城市计一次，跨城报道可出现在多座城市。`,
      `${period}. Counts use reports with city-level location evidence. A report counts once per city and can appear in several cities.`);
    references = ranked.slice(0,3).map(c => ({id:"region:"+c.id,type:"region",label:cityName(c.id,locale),
      detail:t(`${stats.counts[c.id]} 篇可定位报道`,`${stats.counts[c.id]} geolocated reports`),icon:1,href:selectionHref(locale,{...sel,city:c.id,word:""})}));
    if (sel.city !== "guangxi") for (const row of stats.shown.slice(0,3)) references.push({id:"article:"+row.id,type:"article",
      label:row.title,detail:row.date+" · "+row.source,icon:0,href:link("/news/"+encodeURIComponent(row.segment))});
  } else if (topic === "graph") {
    const graph = await getGraphSnapshot();
    const region = city?.id ?? (page === "/knowledge-graph" ? params.get("region") : null);
    const subjects = graph.entities.filter(e => e.elementClass === "subject" && (!region || region==="guangxi" || e.regionIds?.includes(region) || e.parentId===region));
    const named = subjects.filter(e => [e.name,...e.aliases].some(name => name.length > 1 && q.includes(name)));
    const ranked = (named.length ? named : subjects).map(e => ({e, count:new Set(e.relatedArticleIds.filter(id => graph.articleIndex[id])).size}))
      .filter(x => named.length || x.count).sort((a,b) => b.count-a.count || a.e.id.localeCompare(b.e.id));
    meta.dataset=graph.revision.startsWith("archive-") ? t("归档知识图谱","Archived graph")
      : graph.cachedAfterFailure ? t("图谱 · 上次可用版本","Last available graph") : t("知识图谱快照","Graph snapshot");
    meta.revision=graph.revision;
    summary=t("按主体直接关联且可在当前图谱中核对的新闻去重计数。选择主体可打开所在城市的图谱档案。","Entities are ranked by distinct directly linked articles present in this graph revision. Open an entity to inspect its city dossier.");
    references = ranked.slice(0,4).map(({e,count}) => ({id:"entity:"+e.id,type:"entity",label:e.name,
      detail:t(`${count} 条关联报道`,`${count} linked reports`),icon:2,href:link("/knowledge-graph?"+new URLSearchParams({region:e.regionIds?.find(id=>cities.some(c=>c.id===id)) ?? e.parentId ?? "guangxi",entity:e.id}))}));
  } else if (topic === "words") {
    const days=windowDays(q.match(/(7|30|90)\s*(?:天|day)/i)?.[1] ?? params.get("days"));
    const category = /企业|business/i.test(q) ? "enterprise" : /政策|policy/i.test(q) ? "policy" : /技术|technology/i.test(q) ? "technology" : "all";
    const gx=/广西|guangxi/i.test(q);
    const dataset=await getRuntimeChronicle(days);
    const data=topicSummary(dataset,category,gx,locale);
    meta.dataset=dataset.archived?t("词云时间窗 · 归档新闻","Word cloud · archived news"):t("词云时间窗","Word cloud window");
    summary=t(`${dataset.from} 至 ${dataset.to}（UTC+8），样本 ${data.current.length} 篇。一个词在同一篇报道中只计一次。`,
      `${dataset.from} – ${dataset.to} (UTC+8), ${data.current.length} reports. A term counts once per report.`);
    references=data.topics.slice(0,6).map(word=>({id:"topic:"+word.id,type:"topic",label:word.label,detail:t(`${word.count} 篇报道 · 上期 ${word.previous} 篇`,`${word.count} reports · previous window ${word.previous}`),
      icon:3,href:newsHref(locale,{keyword:word.id,category,from:dataset.from,to:dataset.to,guangxi:gx?"only":"all"})}));
    meta.resultsHref=link("/word-cloud?days="+days);
  } else {
    const filters = page === "/news" ? parseNewsFilters(Object.fromEntries(params)) : {};
    const articlePath = page.match(/^\/news\/([^/]+)$/);
    let archived=false;
    const archive=()=>{archived=true};
    if (topic === "business") {
      const days=Number(q.match(/(\d{1,3})\s*(?:天|day)/i)?.[1] ?? 30);
      const {from,to}=cloudWindow(Math.max(1,days));
      const scope={category:"enterprise",guangxi:/广西|guangxi/i.test(q)?"only":"all",from,to} as const;
      const page=await getRuntimeArticlePage({...scope,pageSize:6},true,archive);
      meta.resultsHref=newsHref(locale,scope);
      summary=t(`${from} 至 ${to}，${scope.guangxi==="only"?"广西相关 · ":""}企业动态命中 ${page.totalElements} 篇。此处统计本站报道覆盖，判断企业趋势还需结合原文。`,
        `${from} – ${to}: ${page.totalElements} matching ${scope.guangxi==="only"?"Guangxi-related ":""}business reports. Review individual articles before drawing conclusions about industry trends.`);
      references=page.content.map(a=>articleRef(locale,a));
    } else {
      const terms=searchTerms(q);
      if (follows) terms.push(...searchTerms(prior).filter(term=>!terms.includes(term)).slice(0,2));
      const broad=/最新|近期|最近|latest|recent|本页|this page/i.test(q);
      const detail=articlePath ? await getRuntimeArticleBySlug(decodeURIComponent(articlePath[1]),archive) : undefined;
      const queries=terms.length ? terms : broad || page==="/news" ? [filters.query] : [];
      filters.page=1;
      const pages=await Promise.all(queries.map(query=>getRuntimeArticlePage({...filters,query,pageSize:4},true,archive)));
      const pool=[...new Map(pages.flatMap(p=>p.content).map(a=>[a.id,a])).values()];
      const score=(a:Article)=>terms.reduce((v,term)=>v+(a.title.toLowerCase().includes(term.toLowerCase())?3:0)+(a.summary.toLowerCase().includes(term.toLowerCase())?1:0),0);
      pool.sort((a,b)=>score(b)-score(a) || b.publishedAt.localeCompare(a.publishedAt));
      const entries=detail?[detail,...pool.filter(a=>a.id!==detail.id)]:pool;
      references=entries.slice(0,6).map(a=>articleRef(locale,a));
      meta.resultsHref=newsHref(locale,{...filters,query:terms[0] || filters.query || q.slice(0,120)});
    }
    meta.dataset=archived?t("含归档新闻","Includes archived news"):t("站内新闻资料库","Site news archive");
  }
  if (!references.length && !summary) direct=true;
  meta.contextHitCount=references.length;
  return {references,meta,summary,direct};
}
