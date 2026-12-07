import { useEffect, useRef, useState, type ReactNode } from "react";
import { getArticleRouteSegment, sourceTypeLabels, withLocale } from "@/lib/site";
import { safeWebUrl, shortDate, sourceDomain, sourceTypes, statusCode, type Detail, type Overview, type View } from "@/lib/source-register";
import type { Locale } from "@/lib/types";
import { stateLabel, translate, WebLink } from "./shared";

export interface FileState {view:View; id:string; q:string; filter:string; page:number}
export const fileState=(view:View,id=""):FileState=>({view,id,q:"",filter:"all",page:1});
function Field({name,children}:{name:string;children:ReactNode}) {
  return <div className="reg-field"><dt>{name}</dt><dd>{children}</dd></div>;
}
export function FileDialog({first,context,lang,onExit}:{first:FileState;context:Overview;lang:Locale;onExit:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null),t=translate(lang);
  const [stack,setStack]=useState([first]),[retry,setRetry]=useState(0);
  const state=stack[stack.length-1];
  const [result,setResult]=useState<{key:string;data:Detail|null}|null>(null);
  const params=new URLSearchParams({view:state.view,id:state.id,origin:context.origin,run:context.run?.id || "",
    q:state.q,page:String(state.page),[state.view==="logs"?"status":state.view==="entities"?"region":"type"]:state.filter});
  const key=params.toString(), data=result?.key===key?result.data:undefined;
  const set=(values:Partial<FileState>)=>setStack(prev=>[...prev.slice(0,-1),{...prev[prev.length-1],...values}]);
  const push=(view:View,id:string)=>setStack(prev=>[...prev,fileState(view,id)]);
  useEffect(()=>{ const el=ref.current;el?.showModal(); return ()=>el?.close(); },[]);
  useEffect(()=>{
    if(state.view==="legend")return;
    const controller=new AbortController();
    const timer=setTimeout(async()=>{
      try {
        const res=await fetch("/api/source-register?"+key,{cache:"no-store",signal:controller.signal});
        if(!res.ok)throw new Error();
        const value=await res.json() as Detail;
        if(!controller.signal.aborted)setResult({key,data:value});
      }catch{if(!controller.signal.aborted)setResult({key,data:null});}
    },state.q?140:0);
    return ()=>{clearTimeout(timer);controller.abort()};
  },[key,retry,state.view,state.q]);
  const names:Record<View,string>={sources:t("全部新闻来源","News sources"),entities:t("白名单实体","Whitelist entities"),logs:t("本轮采集日志","Collection records"),
    source:t("来源档案","Source file"),entity:t("准入登记","Entity file"),log:t("本轮采集","Collection record"),legend:t("这些数字如何计算","How the figures are calculated")};
  const listView=state.view==="sources"||state.view==="entities"||state.view==="logs";
  const title=data?.view==="source"?data.source.name:data?.view==="entity"?data.entity.name:data?.view==="log"?data.log.sourceName:names[state.view];
  const list=data&&"list" in data?data.list:null;
  const optionLabels:Record<string,string>= state.view==="entities"?{cn:t("登记中国","Registered in China"),other:t("其他登记","Other registrations"),unknown:t("未标明","Unspecified")}:
    state.view==="sources"?Object.fromEntries(sourceTypes.map(k=>[k,sourceTypeLabels[lang][k]])):
    Object.fromEntries([...new Set(["fetched","failed","skipped","seeded","running",...(data?.view==="logs"?data.statuses:[])])].map(s=>[s,stateLabel(s,t)]));
  const description=(label:string,value:ReactNode)=><Field name={label}>{value}</Field>;
  return <dialog ref={ref} className="source-file-dialog" onCancel={e=>{e.preventDefault();onExit()}} onClick={e=>{if(e.target===ref.current)onExit()}} aria-labelledby="source-file-title">
    <div className="file-inner"><header><div><small>SOURCE &amp; PROVENANCE</small><h2 id="source-file-title">{title}</h2></div><button autoFocus aria-label={t("关闭档案","Close file")} onClick={onExit}>×</button></header>
    {stack.length>1&&<button className="back" onClick={()=>setStack(prev=>prev.slice(0,-1))}>← {t("返回上一层","Back")}</button>}
    {listView&&<div className="file-search"><input type="search" aria-label={t("搜索当前名录","Search this register")} placeholder={t("输入机构名称","Search institutions")} value={state.q} onChange={e=>set({q:e.target.value,page:1})}/>
      <select aria-label={t("筛选当前名录","Filter this register")} value={state.filter} onChange={e=>set({filter:e.target.value,page:1})}><option value="all">{t("全部","All")}</option>
        {Object.entries(optionLabels).map(([k,label])=><option key={k} value={k}>{label}</option>)}</select></div>}
    {state.view==="legend"?<div className="file-copy"><h3>{t("白名单与新闻来源","Entities and sources")}</h3>
      <p>{t(`名录登记了 ${context.counts.entities} 个实体，网站启用了 ${context.counts.sources} 条绑定白名单的来源配置。一个实体可关联多个来源。`,
        `The whitelist includes ${context.counts.entities} entities. There are ${context.counts.sources} active, bound source configurations. An entity can have multiple sources.`)}</p>
      <h3>{t("登记地域与配置等级","Region and configuration level")}</h3><p>{t(`地域取自绑定实体的登记字段。“其他或未标明”包含跨国机构、大洲和缺少地域的记录，其中 ${context.counts.missing} 项未标明。HIGH 等标签是来源配置等级。`,
        `Regions come from the linked entity. Other registrations include international organizations and continents. ${context.counts.missing} entries have no region. HIGH denotes a source configuration level.`)}</p>
      <p>{context.origin==="snapshot"?t("站内快照时间","Site snapshot"):t("站内数据核对时间","Site data checked")} · {shortDate(context.checkedAt,true)}（UTC+8）</p>
    </div>:data===undefined?<p role="status">{t("正在读取档案…","Loading file…")}</p>:data===null?<p role="alert">{t("暂时无法读取这份档案。","This file is temporarily unavailable.")} <button className="back" onClick={()=>{setResult(null);setRetry(x=>x+1)}}>{t("重试","Retry")}</button></p>:<>
      {list&&<p className="file-count" role="status">{t(`共 ${list.total} 项`,`${list.total} results`)}</p>}
      {data.view==="sources"&&data.list.items.map(s=><button className="file-row" key={s.id} onClick={()=>push("source",s.id)}><span>{s.name}<small>{sourceDomain(s.siteUrl)}</small></span><em>{sourceTypeLabels[lang][s.type]} →</em></button>)}
      {data.view==="entities"&&data.list.items.map(e=><button className="file-row" key={e.id} onClick={()=>push("entity",e.id)}><span>{e.name}<small>{e.category}</small></span><em>{e.country || "—"} →</em></button>)}
      {data.view==="logs"&&data.list.items.map(l=><button className="file-row" key={l.sourceId} onClick={()=>push("log",l.sourceId)}><span>{l.sourceName}<small>{shortDate(l.finishedAt||l.startedAt,true)}</small></span><em>{stateLabel(statusCode(l),t)} →</em></button>)}
      {list?.total===0&&<p>{t("没有匹配记录。","No matching records.")} <button className="back" onClick={()=>set({q:"",filter:"all",page:1})}>{t("清除筛选","Clear filters")}</button></p>}
      {list&&list.pages>1&&<div className="file-pagination"><button disabled={list.page===1} onClick={()=>set({page:list.page-1})}>← {t("上一页","Previous")}</button>{list.page} / {list.pages}
        <button disabled={list.page===list.pages} onClick={()=>set({page:list.page+1})}>{t("下一页","Next")} →</button></div>}
      {data.view==="source"&&<><p>{sourceTypeLabels[lang][data.source.type]} · {t("站内收录","Articles in archive")} {data.total??"—"}</p><div className="file-links">
        <WebLink url={data.source.siteUrl}>{t("机构官网","Institution website")} ↗</WebLink><WebLink url={data.source.entry}>{t("采集入口","Collection entry")} ↗</WebLink>
        <a href={withLocale(lang,"/news")+"?"+new URLSearchParams({source:data.source.name})} target="_blank" rel="noopener">{t("该来源全部报道","All coverage")} ↗</a></div>
        <dl>{description(t("来源配置等级","Configuration level"),data.source.trustLevel.toUpperCase())}
          {description(t("白名单实体","Whitelist entity"),data.entity?<button onClick={()=>push("entity",data.entity!.id)}>{data.entity.name} →</button>:"—")}
          {description(t("登记地域","Registered region"),data.entity?.country||"—")}
          {description(t("本轮采集","Collection record"),data.log?<button onClick={()=>push("log",data.log!.sourceId)}>{stateLabel(statusCode(data.log),t)} →</button>:t("本轮暂无记录","No entry for this run"))}</dl>
        <h3>{t("最近收录的报道","Recent coverage")}</h3>
        {data.items.map(a=><article className="file-article" key={a.id}><a target="_blank" rel="noopener" href={withLocale(lang,"/news/"+encodeURIComponent(getArticleRouteSegment(a)))}>{a.title} ↗</a><small>{shortDate(a.publishedAt)} · <WebLink url={a.originalUrl}>{t("逐篇原文","Original article")} ↗</WebLink></small></article>)}
        {!data.items.length&&<p>{data.total===null?t("该名称对应多个来源，尚无法确认报道归属。","This name is ambiguous. Attribution is unavailable."):t("当前暂无已关联报道。","No linked coverage yet.")}</p>}</>}
      {data.view==="entity"&&<><dl>{description(t("登记国家或地域","Registered country or region"),data.entity.country||"—")}{description(t("区域","Region"),data.entity.region||"—")}
        {description(t("机构类别","Category"),data.entity.category||"—")}{description(t("别名","Aliases"),data.entity.aliases.join(" / ")||"—")}{description(t("名录核验日期","Verified on"),data.entity.verifiedAt||"—")}</dl>
        <div className="file-links">{data.entity.evidenceUrl?.split(/[;；,，\s]+/).filter(safeWebUrl).map((u,i)=><WebLink key={u+i} url={u}>{t("登记依据","Registration evidence")} ↗</WebLink>)}</div>
        <h3>{t("绑定的新闻来源","Bound news sources")} · {data.sources.length}</h3>{data.sources.map(s=><button className="file-row" key={s.id} onClick={()=>push("source",s.id)}>{s.name} →</button>)}
        {!data.sources.length&&<p>{t("该实体尚未绑定启用的新闻来源。","This entity has no active news source.")}</p>}</>}
      {data.view==="log"&&<><dl>{description(t("采集状态","Status"),stateLabel(statusCode(data.log),t))}{description(t("开始时间","Started")+" (UTC+8)",shortDate(data.log.startedAt,true))}
        {description(t("完成时间","Finished")+" (UTC+8)",shortDate(data.log.finishedAt,true))}
        {([["fetchedCount",t("发现链接","Discovered")],["candidateCount",t("候选","Candidates")],["acceptedCount",t("通过","Accepted")],["rejectedCount",t("拒绝","Rejected")],["publishedCount",t("本轮入库","Stored")],["duplicateCount",t("重复","Duplicates")]] as const)
          .map(([k,label])=><Field key={k} name={label}>{data.log[k]??"—"}</Field>)}</dl><h3>{t("诊断记录","Diagnostic record")}</h3>
        <p>{data.log.errorMessage || data.log.note || "—"}</p>{data.log.errorMessage&&data.log.note&&<p>{data.log.note}</p>}
        {data.source&&<button className="back" onClick={()=>push("source",data.source!.id)}>{t("查看来源档案","Open source file")} →</button>}</>}
    </>}</div></dialog>;
}
