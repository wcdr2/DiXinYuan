import type { ArticleFilters } from "@/lib/data";
import topicAliases from "@/datasets/config/keyword-aliases.json";
import { cities } from "@/lib/map-atlas";
import { cloudWindow, dateInTaipei, validDate } from "@/lib/news-insights";
import { parseNewsFilters } from "@/lib/news-archive";
import type { AIChatRequestBody } from "./types";

type City = (typeof cities)[number];
type CountScope = { filters: ArticleFilters; cityText?: City };
type CountRequest = CountScope | "clarify";
const newsNoun = /新闻|报道|文章|资讯|稿件|\b(news|articles?|reports?|stories)\b/i;
export const quantity = /多少|几[篇条个家类种]|有少|数量|总[数量]|总计|\b(how many|number of|count|total)\b/i;
// Strip only the question frame. Remaining qualifiers must be accounted for
// before any inventory number can be presented as an answer.
export function remainingCountTerms(text: string) {
  return text
    .replace(/截至目前|目前|当前|现在|请问|请|告诉我|想知道|我想问|一下|我们|你们|这个网站|这个站点|本网站|网站|本站|站内|站点|系统|全站|全库/g,"")
    .replace(/一共|总共|合计|共计|总计|统计|共有|收录|收集|搜集|总数量|数量|总量|总数|多少|有少|几(?=[篇条个家类种])|全部|所有/g,"")
    .replace(/其中|那么|那|里面|上面|[里中内上的有是了共篇条个呢吗啊]/g,"")
    .replace(/\b(?:how many|number of|what about|how about|total|count|there|current(?:ly)?|now|whole|entire|sitewide|website|site|portal|are|is|do|does|have|has|the|this|our|in|for|on|at|and|of|what|all)\b/gi,"")
    .replace(/[\s，。？！、,.?!：:]/g,"");
}
const wholeSite = /全站|全库|全部新闻|所有新闻|sitewide|whole (?:site|archive)|entire (?:site|archive)/i;
const currentView = /本页|当前筛选|这些结果|这个列表|当前列表|this (?:view|list|selection)|current filters/i;
const follow = /^(?:那|其中|这当中|换[成到]|what about|how about|and\b)|呢[？?。\s]*$/i;
const scopeHint = /广西|guangxi|今天|本月|近\s*\d+|政策|企业|技术|policy|business|technology/i;
const categories = [
  ["policy", /政策(?:观察|类)?|\bpolicy\b/i],
  ["enterprise", /企业(?:动态|类)?|\b(?:business|enterprise|corporate)\b/i],
  ["technology", /技术(?:进展|类)?|\b(?:technology|tech)\b/i],
] as const;

function cityPattern(city: City) {
  return new RegExp(city.name.replace(/市$/, "") + "市?|\\b" + city.en + "\\b", "i");
}

function parseCount(q: string, previous: CountScope | null, pageFilters: ArticleFilters | null, now: Date): CountRequest | null {
  const cityMatches = cities.filter(city => cityPattern(city).test(q));
  const onList = currentView.test(q) && pageFilters !== null;
  const elliptical = !!previous && (follow.test(q) || /^(?:近|最近|过去)/.test(q)) &&
    (!!cityMatches.length || scopeHint.test(q) || quantity.test(q));
  const wantsCount = quantity.test(q) || /新闻数(?:目|量)?[？?。\s]*$/.test(q);
  if ((!wantsCount || !(newsNoun.test(q) || onList || /几篇|多少篇/.test(q))) && !elliptical) return null;
  // Other modules and questions about the contents of one article have their own evidence.
  if (/图谱|节点|关系数|词云|采集记录|日志|graph|word cloud|这篇|这条报道|this (?:article|story)|(?:多少|几)(?:个|座|家)?(?:城市|来源|企业|机构|关键词)|how many (?:cities|sources|companies|terms)\b/i.test(q)) return null;
  const inherit = onList ? pageFilters : elliptical && !wholeSite.test(q) ? previous?.filters : {};
  const filters: ArticleFilters = {...inherit};
  delete filters.page; delete filters.pageSize; delete filters.sort;
  let rest = q.replace(currentView,"");

  const exact = rest.match(/[“「『"]([^”」』"]{1,100})[”」』"]/u);
  if (exact) {
    filters.query = exact[1];
    rest = rest.replace(exact[0], "").replace(/搜索|包含|提到|提及|含有|检索|关键词|\b(?:mentioning|containing|matching|search for)\b/gi,"");
  }
  else {
    const known = topicAliases.flatMap(entry=>entry.aliases).filter(term=>rest.toLowerCase().includes(term))
      .sort((a,b)=>b.length-a.length)[0];
    if (known) {
      filters.query=known;
      const index=rest.toLowerCase().indexOf(known);
      rest=rest.slice(0,index)+rest.slice(index+known.length);
    }
  }
  const citiesInScope = cityMatches.filter(city => cityPattern(city).test(rest));
  if (citiesInScope.length > 1) return "clarify";
  const city = citiesInScope[0];
  const textOnly = /搜索|检索|包含|提到|提及|含有|\b(?:mention(?:ing)?|contain(?:ing)?|search)\b/i.test(q);
  if (city) {
    if (textOnly && !filters.query) {
      filters.query = city.name; delete filters.region;
    } else filters.region = city.id;
    if (!exact && previous?.cityText && filters.query === previous.cityText.name && !textOnly) delete filters.query;
    rest = rest.replace(cityPattern(city),"");
  }
  if (/广西|\bGuangxi\b/i.test(rest)) {
    filters.guangxi="only"; rest=rest.replace(/广西(?:壮族自治区)?|\bGuangxi\b/gi,"");
  }
  const cats=categories.filter(([,pattern])=>pattern.test(rest));
  if (cats.length>1) return "clarify";
  if (cats[0]) { filters.category=cats[0][0]; rest=rest.replace(cats[0][1],""); }
  const language=rest.match(/中文|英文|英语|\bEnglish\b|\bChinese\b/i);
  if (language) { filters.language=/中文|chinese/i.test(language[0])?"zh":"en"; rest=rest.replace(language[0],""); }

  const days = rest.match(/(?:最近|过去|近)\s*(\d{1,3})\s*[天日]|(?:last|past)\s+(\d{1,3})\s+days?/i);
  const calendar = rest.match(/今天|今日|昨天|昨日|本月|今年|today|yesterday|this month|this year/i);
  const explicitDate = rest.match(/\b(\d{4}-\d{2}-\d{2})(?:\s*(?:至|到|~|—|to)\s*(\d{4}-\d{2}-\d{2}))?/i);
  if (days) {
    const n=Number(days[1] ?? days[2]);
    if (!n) return "clarify";
    const {from,to}=cloudWindow(n,now);
    Object.assign(filters,{from,to}); rest=rest.replace(days[0],"");
  } else if (calendar) {
    const date=dateInTaipei(now), term=calendar[0];
    const yesterday=dateInTaipei(new Date(now.getTime()-86400000));
    filters.to=/昨|yesterday/i.test(term)?yesterday:date;
    filters.from=/月|month/i.test(term)?date.slice(0,7)+"-01":/年|year/i.test(term)?date.slice(0,4)+"-01-01":filters.to;
    rest=rest.replace(term,"");
  } else if (explicitDate) {
    const from=validDate(explicitDate[1]), to=validDate(explicitDate[2] ?? explicitDate[1]);
    if (!from || !to || to<from) return "clarify";
    Object.assign(filters,{from,to}); rest=rest.replace(explicitDate[0],"");
  }
  if (/全部时段|所有时段|all (?:time|dates)/i.test(rest)) {
    delete filters.from; delete filters.to;
    rest=rest.replace(/全部时段|所有时段|all (?:time|dates)/i,"");
  }
  const residue = remainingCountTerms(rest
    .replace(/(?:新闻|文章|报道)(?:数目|数(?!量))?|稿件|资讯|资料库|相关|有关|关于|地区标签|地区|区域|城市|筛选|结果|换成|换到|按|以发布时间|发布于?|搜索|检索|包含|提到|提及|含有|关键词|数据|记录/g,"")
    .replace(/\b(?:articles?|reports?|stories|news|items?|archive|related to|about|published|mentions?|mentioning|containing|tagged|from|as of|by|to)\b/gi,""));
  // Never drop an unrecognised constraint and silently report the whole archive.
  if (residue) {
    if (!wantsCount) return null;
    return "clarify";
  }
  const ambiguousCity = city && !textOnly && !exact && !filters.query && !filters.keyword && !/地区|区域|标签|定位|tagged|region filter/i.test(q);
  const cityText = ambiguousCity ? city : !city && !textOnly && !filters.query && elliptical && filters.region===previous?.cityText?.id ? previous?.cityText : undefined;
  return {filters,cityText};
}

export function newsCountRequest(input: AIChatRequestBody, now: Date): CountRequest | null {
  const list = /^\/(zh|en)\/news\/?$/.test(input.pathname)
    ? parseNewsFilters(Object.fromEntries(new URLSearchParams(input.search))) : null;
  let previous: CountScope | null = null, result: CountRequest | null = null;
  for (const message of input.messages) {
    if (message.role !== "user") continue;
    result = parseCount(message.content.trim(),previous,list,now);
    previous = result && result !== "clarify" ? result : null;
  }
  return result;
}
