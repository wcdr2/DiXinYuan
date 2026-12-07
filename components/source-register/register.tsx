"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getDictionary, getSiteNavItems, withLocale } from "@/lib/site";
import { directoryFilters, filterParams, type DirectoryFilters, type Overview, type View } from "@/lib/source-register";
import type { Locale } from "@/lib/types";
import { Directory } from "./directory";
import { Evidence } from "./evidence";
import { FileDialog, fileState, type FileState } from "./file-dialog";
import { Icon, type IconName } from "./icon";
import { translate } from "./shared";

export function SourceRegister({lang,initial,initialFilters}:{lang:Locale;initial:Overview;initialFilters:DirectoryFilters}) {
  const t=translate(lang),name=getDictionary(lang).siteName;
  const [data,setData]=useState(initial),[filters,setFilters]=useState(initialFilters);
  const [file,setFile]=useState<{first:FileState;context:Overview}|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(false);
  const query=filterParams(filters).toString(),loaded=useRef(filterParams(initialFilters).toString());
  const open=(view:View,id="")=>setFile({first:fileState(view,id),context:data});
  useEffect(()=>{
    const pop=()=>setFilters(directoryFilters(new URLSearchParams(location.search)));
    window.addEventListener("popstate",pop);
    return ()=>window.removeEventListener("popstate",pop);
  },[]);
  useEffect(()=>{
    let controller:AbortController|undefined,disposed=false;
    async function refresh() {
      if(document.hidden)return;
      controller?.abort();
      const current=new AbortController();
      controller=current;setBusy(true);
      try{
        const response=await fetch("/api/source-register?"+query,{cache:"no-store",signal:current.signal});
        if(!response.ok)throw new Error();
        const value=await response.json() as Overview;
        if(!disposed&&!current.signal.aborted){setData(value);setError(false);loaded.current=query}
      }catch{if(!disposed&&!current.signal.aborted)setError(true)}
      finally{if(!disposed&&!current.signal.aborted)setBusy(false)}
    }
    if(loaded.current===query)setBusy(false);
    const timeout=loaded.current!==query?window.setTimeout(refresh,150):undefined;
    const timer=window.setInterval(refresh,30000);
    document.addEventListener("visibilitychange",refresh);
    return ()=>{disposed=true;controller?.abort();window.clearTimeout(timeout);window.clearInterval(timer);document.removeEventListener("visibilitychange",refresh)};
  },[query]);
  const change=(values:Partial<DirectoryFilters>)=>{
    const next={...filters,...values,page:values.page??1};
    setFilters(next);
    const search=filterParams(next).toString(),url=location.pathname+(search?"?"+search:"")+"#directory";
    if("q" in values) history.replaceState(history.state,"",url); else history.pushState(history.state,"",url);
  };
  function metrics(title:string,icon:IconName,view:"sources"|"entities",total:number,cn:number,missing:number) {
    return <div className="reg-metric-group"><button className="reg-metric-title" onClick={()=>open(view)}><Icon name={icon}/>{title}</button>
      {[[total,view==="sources"?t("新闻来源总数","Sources"):t("白名单总数","Entities")],[cn,t("登记中国","China")],[total-cn,missing?t("其他或未标明","Other / unspecified"):t("其他登记","Other")]].map(([value,label],i)=>
      <button className={"reg-metric"+(i===0?" reg-main-metric":"")} key={label} onClick={()=>open("legend")}><b>{value}</b><small>{label}</small></button>)}</div>;
  }
  const search=()=>{document.getElementById("directory")?.scrollIntoView();document.getElementById("register-search")?.focus({preventScroll:true})};
  return <div className="source-register" lang={lang}><div className="reg-stage" id="register-top">
    <header className="reg-header"><Link className="reg-brand" href={withLocale(lang)}><strong>GXGEO</strong><span>{name}</span></Link>
      <nav aria-label={t("网站导航","Site navigation")}>{getSiteNavItems(lang,["home","news","wordCloud","industryChain","map","topicOne","aiKnowledgeBase","graph","sources","about"]).map(item=>
        <Link key={item.section} href={item.href} aria-current={item.section==="sources"?"page":undefined} prefetch={false}>{item.label}</Link>)}</nav>
      <div className="reg-utility"><Link href={withLocale(lang==="zh"?"en":"zh","/sources")+(query?"?"+query:"")} hrefLang={lang==="zh"?"en":"zh"}>中文 / EN</Link>
        <button aria-label={t("搜索来源","Search sources")} onClick={search}><Icon name="search"/></button></div></header>
    <section className="reg-hero" aria-labelledby="source-title">
      <div className="reg-art" aria-hidden="true"><span className="glass-origin">{t("原始来源","Original source")}</span><span className="glass-run">{t("采集记录","Collection record")}</span><span className="glass-output">{t("结构化内容","Structured content")}</span>
        <strong className="glass-org">{t("广西壮族自治区","Guangxi Department")}<br/>{t("自然资源厅","of Natural Resources")}</strong><span className="glass-domain">dnr.gxzf.gov.cn</span>
        <span className="glass-record">{t("记录字段示意","Record fields")}</span><div className="glass-fields">{[t("来源名称","Source"),t("原文链接","Original URL"),t("采集入口","Entry URL"),t("候选状态","Candidate"),t("处理结果","Result"),t("完成日期","Finished")].map(x=><span key={x}>{x}</span>)}</div></div>
      <div className="reg-hero-copy"><div className="reg-kicker">SOURCE &amp; PROVENANCE</div><div className="reg-chapter">{t("来源说明","Source register")}</div>
        <h1 id="source-title">{t("让每一条信息","Every story,")}<br/><span>{t("都有据可循。","traced to its source.")}</span></h1>
        <h2>{t("数据来源与自动更新说明","Data sources and collection")}</h2><p>{t("仅允许进入白名单的来源参与自动发布链路，","The archive collects from registered sources.")}<br/>{t("保留采集日志、原文链接与来源说明。","Explore originals, publishers and collection records.")}</p>
        <div className="reg-hero-controls">
          <div className="reg-hero-actions"><a className="mint" href="#directory">{t("浏览来源目录","Explore sources")} <Icon name="arrowUp"/></a><a href="#logs">{t("查看更新日志","Collection log")} <Icon name="down"/></a></div>
          <div className="reg-hero-links"><button onClick={()=>open("entities")}>{t("白名单准入","Whitelist")}</button><span>/</span><a href="#directory">{t("原文链接","Originals")}</a><span>/</span><a href="#logs">{t("日志留痕","Run records")}</a></div>
        </div></div>
      <div className="reg-stats">{metrics(t("白名单实体","Whitelist"),"layers","entities",data.counts.entities,data.counts.entitiesCN,data.counts.missing)}
        {metrics(t("新闻来源","Sources"),"file","sources",data.counts.sources,data.counts.sourcesCN,data.counts.sourcesMissing)}</div>
    </section>
    <Directory lang={lang} data={data} filters={filters} change={change} open={open} busy={busy} error={error}/>
    <Evidence data={data} lang={lang} open={open}/>
    <footer className="reg-footer"><div className="reg-brand"><strong>GXGEO</strong><span>{name}</span></div><span>{t("公开来源 · 原文可追溯","Public sources · traceable originals")}</span>
      <div><a href="#register-top">{t("来源说明","Sources")}</a> / <Link href={withLocale(lang,"/about")}>{t("项目介绍","About")}</Link> / <a href="#register-top">{t("返回顶部","Back to top")} ↑</a></div></footer>
  </div>{file&&<FileDialog lang={lang} first={file.first} context={file.context} onExit={()=>setFile(null)}/>}</div>;
}
