import Link from "next/link";
import type { CSSProperties } from "react";
import type { Locale } from "@/lib/types";
import { localizedHref } from "@/lib/ai/scenarios";
import type { AnswerMeta } from "@/lib/ai/types";

export function Icon({index}:{index:number}) {
  return <span className="ig" aria-hidden="true" style={{"--pos":index*100/18+"%"} as CSSProperties}/>;
}
const views = {
  directory:[12,"来源目录","Source directory","探索信息的源头","Explore the source register","按机构类型与地域查看来源","Filter publishers by type and region","打开来源说明","Open directory","/sources#directory"],
  workflow:[4,"采集流程","Collection workflow","从原始来源到站内内容","From publisher to portal","了解发现、筛选与核对过程","See discovery, filtering and verification","查看追溯流程","Trace the workflow","/sources#evidence"],
  logs:[13,"更新记录","Run records","查看最近一次采集","Inspect the latest collection","了解状态、结果与完成日期","Check status, results and completion time","查看更新日志","Open collection log","/sources#logs"],
  map:[1,"城市地图","City map","进入广西城市观察","Explore Guangxi’s cities","逐城查看可定位的公开报道","Inspect geolocated reporting","打开专题地图","Open map","/map?region=guangxi&days=all"],
  graph:[2,"知识图谱","Knowledge graph","追溯主体之间的关系","Trace entity relationships","按城市核对主体与关联报道","Inspect entities and supporting reports","打开知识图谱","Open graph","/knowledge-graph"],
  news:[0,"新闻资料","News archive","核对报道与原文","Read the original evidence","按时间、来源与关键词检索","Search by date, publisher or keyword","进入新闻资料库","Browse news","/news"],
  matched:[5,"查询范围","Query scope","查看相同口径的结果","Inspect the same selection","沿用本轮回答的筛选条件","Reopen the filters used for this answer","查看匹配记录","Browse results","/news"],
} as const;
export function Related({locale,meta}:{locale:Locale;meta?:AnswerMeta}) {
  const en=locale==="en";
  const keys: (keyof typeof views)[]=meta && ["sources","local","logs"].includes(meta.topic)?["directory","workflow","logs"]:
    meta?.topic==="graph"?["graph","map","news"]:meta?.resultsHref?["matched","news","directory"]:["news","graph","directory"];
  return <aside className="further"><p className="eyebrow">EXPLORE FURTHER</p><h2>{en?"Related views":"相关入口"}</h2>
    {keys.map(k=>{const v=views[k];return <Link prefetch={false} className="related" key={k} href={k==="matched" && meta?.resultsHref?localizedHref(meta.resultsHref,locale):"/"+locale+v[9]}>
      <small><Icon index={v[0]}/>{v[en?2:1]}</small><strong>{v[en?4:3]}</strong><span className="sub">{v[en?6:5]}</span><em>{v[en?8:7]} ↗</em></Link>})}
  </aside>;
}
