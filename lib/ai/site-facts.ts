import { getRuntimeArticlePage } from "@/lib/backend-data";
import type { ArticleFilters } from "@/lib/data";
import { getGraphScope, getGraphSnapshot } from "@/lib/knowledge-graph-runtime";
import { cities, cityName } from "@/lib/map-atlas";
import { newsHref } from "@/lib/news-archive";
import { categoryLabels, getDictionary, getSiteNavItems, withLocale } from "@/lib/site";
import { registerForAssistant } from "@/lib/source-register-runtime";
import { sourceTypes } from "@/lib/source-register";
import type { Locale } from "@/lib/types";
import type { ChatContext } from "./context";
import { newsCountRequest, quantity, remainingCountTerms } from "./news-count";
import type { AIChatRequestBody, ReferenceItem } from "./types";

function scopeLabel(locale: Locale, f: ArticleFilters) {
  const zh = locale === "zh";
  return [
    f.region && f.region !== "all" && (zh ? "地区标签「"+cityName(f.region,locale)+"」" : "Region tag: "+cityName(f.region,locale)),
    f.query && (zh ? "搜索「"+f.query+"」" : 'Search “'+f.query+'”'),
    f.keyword && (zh ? "主题词「"+f.keyword+"」" : "Keyword: "+f.keyword),
    f.guangxi === "only" && (zh ? "广西相关" : "Guangxi-related"),
    f.category && f.category !== "all" && categoryLabels[locale][f.category],
    f.source && f.source !== "all" && f.source,
    f.language && f.language !== "all" && (f.language==="zh" ? (zh?"中文":"Chinese") : (zh?"英文":"English")),
    (f.from || f.to) && [f.from || "…", f.to || "…"].join(" — ")+" (UTC+8)",
  ].filter(Boolean).join(" · ") || (zh ? "全站公开新闻" : "All published articles");
}

function result(summary: string, dataset: string, references: ReferenceItem[], asOf: string, revision?: string): ChatContext {
  return {direct:true,summary,references,meta:{topic:"facts",contextHitCount:references.length,
    resultsHref:references[0]?.href,dataset,asOf,revision}};
}

async function newsReading(locale: Locale, filters: ArticleFilters) {
  let archived=false;
  const {totalElements}=await getRuntimeArticlePage({...filters,page:1,pageSize:1},true,()=>{archived=true});
  if (!Number.isSafeInteger(totalElements) || totalElements<0) throw new Error("Invalid archive total");
  const href=newsHref(locale,filters), label=scopeLabel(locale,filters);
  const count=totalElements.toLocaleString(locale==="zh"?"zh-CN":"en-GB");
  const detail=locale==="zh" ? count+" 篇" : count+(totalElements===1?" article":" articles");
  const archiveNote=archived ? (locale==="zh"?"（归档快照）":" (archived snapshot)") : "";
  const ref: ReferenceItem={type:"collection",id:"count:"+href,label,detail:detail+archiveNote,href,icon:0};
  return {ref,archived,line:label+(locale==="zh"?"共 ":": ")+ref.detail+(locale==="zh"?"。":".")};
}

export async function getSiteFacts(input: AIChatRequestBody): Promise<ChatContext | null> {
  const {locale}=input, zh=locale==="zh", now=new Date(), stamp=now.toISOString();
  const q=input.messages.at(-1)!.content.trim();
  const link=(path:string)=>withLocale(locale,path);
  const intro=/^(?:请(?:介绍|说明)(?:一下)?(?:本站|这个网站)|(?:本站|这个网站|你们网站|网站)(?:是(?:干什么|做什么)的|叫什么(?:名字)?|有(?:哪些|什么)板块|有哪些功能)|介绍一下(?:这个)?网站|what (?:is this (?:site|website|portal)(?: about)?|sections does (?:this|the) site have))[？?。\s]*$/i;
  if (intro.test(q)) {
    const dict=getDictionary(locale), sections=getSiteNavItems(locale);
    const summary=dict.siteName+(zh?"。":". ")+dict.siteTagline+(zh?"。站内可访问":". Explore ")+sections.filter(item=>item.section!=="home").map(item=>item.label).join(zh?"、":", ")+(zh?"。":".");
    return result(summary,zh?"项目介绍":"About the project",[{type:"collection",id:"about",label:dict.siteName,detail:dict.siteTagline,href:link("/about"),icon:4}],stamp);
  }

  // Restrict inventory questions to the register itself; a count of news by a
  // publisher or a question about an individual graph entity has a different scope.
  const sourceInventory = /来源|数据源|新闻源|\b(sources?|publishers?)\b/i.test(q) &&
    !remainingCountTerms(q.replace(/已启用|启用|数据来源|数据源|新闻来源|新闻源|来源|几?[家种类]|机构|广西|本地|\b(active|registered|local|data|sources?|publishers?|guangxi)\b/gi,""));
  if (quantity.test(q) && sourceInventory && !/篇|条|多少新闻|多少报道/.test(q)) {
    const catalog=await registerForAssistant();
    const local=/广西|本地|local|guangxi/i.test(q);
    const pool=local ? catalog.localSources : catalog.sources;
    const types=sourceTypes.filter(type=>pool.some(s=>s.type===type));
    const label=local?(zh?"广西本地来源":"Guangxi-based sources"):(zh?"启用来源":"Registered sources");
    const detail=zh?`${pool.length} 个来源，覆盖 ${types.length} 类机构`:`${pool.length} publishers across ${types.length} institution types`;
    const archived=catalog.origin==="snapshot";
    const dataset=archived?(zh?"归档来源目录":"Archived source register"):(zh?"来源目录":"Source register");
    return result((zh?dataset+"中，":"In the "+dataset+", ")+label+(zh?"共 ":" — ")+detail+(zh?"。":"."),
      dataset,[{type:"source",id:local?"register:local":"register:all",label,detail,href:link("/sources#directory"),icon:4}],catalog.checkedAt || stamp);
  }
  const graphUnits=/节点|实体|关系|连线|\b(nodes?|entities|edges?|relationships?)\b/i;
  if (quantity.test(q) && graphUnits.test(q) && !/新闻|报道|关联.*的|报道|文章|articles?|reports?/i.test(q)) {
    let rest=q.replace(/知识图谱|图谱|知识网络|数据集|和|与|各|实体|节点|关系|连线|边|\b(?:graph|knowledge|nodes?|entities|edges?|relationships?)\b/gi,"");
    const selected=cities.filter(c=>q.includes(c.name) || q.toLowerCase().includes(c.en.toLowerCase()));
    const city=selected[0];
    if(city) rest=rest.replace(city.name+"市","").replace(city.name,"").replace(new RegExp(city.en,"i"),"");
    if(!remainingCountTerms(rest) && selected.length<2) {
      const graph=await getGraphSnapshot();
      const subset=city?getGraphScope(graph,city.id).dataset:graph;
      const label=(city?cityName(city.id,locale)+" · ":"")+(zh?"知识图谱":"Knowledge graph");
      const detail=zh?`${subset.entities.length} 个实体、${subset.edges.length} 条关系`:`${subset.entities.length} entities and ${subset.edges.length} relationships`;
      const dataset=graph.revision.startsWith("archive-")?(zh?"归档知识图谱":"Archived graph"):
        graph.cachedAfterFailure?(zh?"上次可用图谱":"Last available graph"):label;
      return result(label+(zh?"共 ":" — ")+detail+(zh?"。":"."),dataset,[{type:"collection",id:"graph:"+(city?.id ?? "all"),
        label,detail,href:link("/knowledge-graph"+(city?"?region="+city.id:"")),icon:2}],stamp,graph.revision);
    }
  }

  const request=newsCountRequest(input,now);
  if (!request) return null;
  if (request==="clarify") {
    const label=zh?"新闻资料库":"News archive";
    const help=zh?"请明确要统计的范围，例如「桂林地区近 30 天有多少篇新闻」，或把要搜索的词放在引号里，例如「有多少篇新闻提到“北斗”」。":
      'Please specify a news filter, such as “How many articles in Guilin in the last 30 days?” or put a search term in quotes, such as “How many articles mention \"BeiDou\"?”.';
    return result(help,label,[{type:"collection",id:"news:filters",label,detail:zh?"查看可用筛选条件":"View available filters",href:newsHref(locale),icon:0}],stamp);
  }
  const {filters,cityText}=request;
  const scopes=[filters];
  if (cityText) scopes.push({...filters,region:undefined,query:cityText.name});
  const readings=await Promise.all(scopes.map(scope=>newsReading(locale,scope)));
  const summary=readings.map(r=>r.line).join(zh?"":" ")+(cityText?(zh?"两组结果可能重叠，分别点击可查看各自的新闻列表。":" These groups may overlap. Open either result to see the matching articles."):"");
  const dataset=readings.some(r=>r.archived)?(zh?"新闻资料库 · 含归档统计":"News archive · includes snapshot counts"):(zh?"站内新闻资料库":"Site news archive");
  return result(summary,dataset,readings.map(r=>r.ref),stamp);
}
