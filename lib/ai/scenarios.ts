import type { Locale } from "@/lib/types";
import type { Topic } from "./types";

export const questions = {
  sources: ["本站的数据来源主要有哪些？", "What are the main sources of this portal’s data?"],
  local: ["有哪些广西本地来源？", "Which sources are based in Guangxi?"],
  logs: ["如何查看采集记录？", "How can I check the collection log?"],
  cities: ["专题地图里哪些城市值得关注？", "Which cities stand out in the thematic map?"],
  city: ["桂林有哪些可以追溯的线索？", "What can I trace in Guilin?"],
  graph: ["图谱中哪些主体关联的报道较多？", "Which entities have more linked reporting?"],
  business: ["广西近期有哪些企业动态？", "What is new for Guangxi businesses?"],
  words: ["最近30天词云有哪些高频词？", "What are the top terms in the 30-day word cloud?"],
} as const;
export type Scenario = keyof typeof questions;
export const starters = [
  { key:"business", icon:5, label:["企业动态","Business news"], title:questions.business },
  { key:"cities", icon:1, label:["城市观察","City watch"], title:["哪些城市值得关注？","Which cities should I explore?"] },
  { key:"graph", icon:2, label:["知识关联","Knowledge graph"], title:["图谱中有哪些活跃主体？","Which entities have supporting news?"] },
  { key:"sources", icon:4, label:["可信来源","Trusted sources"], title:["本站数据来自哪里？","Where does the data come from?"] },
] as const;
export const topicTitles: Record<Topic, readonly [string,string]> = {
  facts:["站点资料","Site facts"],
  business:["企业观察","Business research"], cities:["空间观察","City research"], city:["空间观察","City research"],
  graph:["主体研究","Entity research"], sources:["来源研究","Source research"], local:["来源研究","Source research"],
  logs:["采集记录","Collection log"], words:["词云观察","Word atlas"], search:["资料检索","Evidence search"],
};
export function followUps(topic: Topic): Scenario[] {
  if (topic === "sources") return ["logs","local"];
  if (topic === "local" || topic === "logs") return [topic === "local" ? "logs" : "local","sources"];
  if (topic === "cities") return ["city","graph"];
  if (topic === "graph" || topic === "city") return ["cities","business"];
  return ["words","sources"].filter(k => k !== topic) as Scenario[];
}
export function localizedHref(href: string, locale: Locale) {
  return href.replace(/^\/(zh|en)(?=[/?#]|$)/, "/" + locale);
}
