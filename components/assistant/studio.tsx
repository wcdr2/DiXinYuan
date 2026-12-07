"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/types";
import { getSiteNavItems } from "@/lib/site";
import { getOrigin, restoreKey, writeTab } from "@/lib/ai/browser-session";
import { followUps, localizedHref, questions, starters, topicTitles } from "@/lib/ai/scenarios";
import { questionLimit } from "@/lib/ai/types";
import { AnswerText } from "./answer-text";
import { Icon, Related } from "./navigation";
import { useConversation } from "./use-conversation";

const sideNav = [
  [0,"新闻动态","News archive","/news"],[1,"城市地图","City map","/map"],[2,"知识图谱","Knowledge graph","/knowledge-graph"],
  [3,"产业词云","Word cloud","/word-cloud"],[4,"来源说明","Source notes","/sources"],
] as const;
function Composer({locale,follow,value,change,submit,stop,busy,ready}:{
  locale:Locale;follow:boolean;value:string;change:(s:string)=>void;submit:(s:string)=>void;stop:()=>void;busy:boolean;ready:boolean;
}) {
  const en=locale==="en";
  const composing=useRef(false);
  const placeholder=follow?(en?"Continue the conversation…":"继续追问，深入了解…"):(en?"What would you like to know about Guangxi?":"想了解广西产业的什么？");
  return <form className="compose" onSubmit={e=>{e.preventDefault();if(!busy)submit(value)}}>
    <textarea rows={1} maxLength={questionLimit} value={value} onChange={e=>change(e.target.value)} aria-label={placeholder} placeholder={placeholder}
      onCompositionStart={()=>{composing.current=true}} onCompositionEnd={()=>{composing.current=false}}
      onKeyDown={e=>{if(e.key==="Enter" && !e.shiftKey && !composing.current && !e.nativeEvent.isComposing && e.nativeEvent.keyCode!==229) {
        e.preventDefault();if (!busy)submit(value);
      }}}/>
    {!follow && <p className="composehint">{en?"Ask about businesses, cities, graph relationships or data sources.":"可以询问企业动态、城市热点、图谱关系与数据来源"}</p>}
    <div className="composefoot"><span className="mode"><Icon index={0}/>{en?"Site Q&A":"站内问答"}</span><span className="count">{value.length} / {questionLimit}</span>
      {busy?<button key="stop" type="button" className="send" onClick={stop}>{en?"Stop":"停止"}</button>:
        <button key="send" className="send" type="submit" disabled={!ready}><span aria-hidden="true">➤</span> {en?"Send":"发送"}</button>}</div>
  </form>;
}
export function AssistantStudio({locale}:{locale:Locale}) {
  const en=locale==="en", l=en?1:0, router=useRouter();
  const {state,selected,ready,busy,draft,select,vote,ask,stop,reset}=useConversation(locale);
  const [showEvidence,evidence]=useState(false),[showHistory,history]=useState(false),[notice,notify]=useState("");
  const studio=useRef<HTMLDivElement>(null);
  const focusInput=()=>requestAnimationFrame(()=>studio.current?.querySelector("textarea")?.focus({preventScroll:true}));
  const leave=useCallback(()=>{
    writeTab(restoreKey,true);
    router.replace(getOrigin(locale).url,{scroll:false});
  },[locale,router]);
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{if(e.key==="Escape" && !e.isComposing){e.preventDefault();leave()}};
    window.addEventListener("keydown",key);
    return ()=>window.removeEventListener("keydown",key);
  },[leave]);
  useEffect(()=>{evidence(false);history(false);notify("")},[selected?.id]);
  useEffect(()=>{if (!notice)return;const timer=setTimeout(()=>notify(""),2800);return ()=>clearTimeout(timer)},[notice]);
  async function copyAnswer() {
    if (!selected) return;
    const value=[selected.question,selected.reply,...selected.references.map(r=>r.label+" · "+r.detail+"\n"+new URL(localizedHref(r.href,locale),location.origin).href)].join("\n\n");
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(value);
      else {
        const el=document.createElement("textarea");el.value=value;document.body.append(el);el.select();
        const ok=document.execCommand("copy");el.remove();if(!ok) throw new Error();
      }
      notify(en?"Answer and evidence links copied.":"已复制回答和出处链接");
    } catch {notify(en?"Select the answer to copy it manually.":"请选中回答文字手动复制");}
  }
  const topic=selected?.meta?.topic ?? "search";
  const composer=<Composer locale={locale} follow={!!selected} value={state.draft} change={draft} submit={ask} stop={stop} busy={busy} ready={ready}/>;
  return <div id="gxgeo-assistant" lang={en?"en":"zh-CN"} ref={studio}>
    <nav className="globalnav" aria-label={en?"Site navigation":"站点导航"}>
      <Link className="brand" href={"/"+locale} aria-label="GXGEO"><span className="mount"/>GXGEO</Link>
      <div className="navitems">{getSiteNavItems(locale).map(item=>item.external?<a key={item.section} href={item.href}>{item.label}</a>:
        <Link key={item.section} prefetch={false} href={item.href}>{item.label}</Link>)}</div>
      <div className="language">{(["zh","en"] as const).map((lang,i)=><span key={lang}>{i===1?" / ":""}<Link prefetch={false}
        href={`/${lang}/assistant`} hrefLang={lang} aria-current={lang===locale?"page":undefined}>{i===1?"EN":"中文"}</Link></span>)}</div>
    </nav>
    <div className="desktop"><section className="frame" aria-label="GXGEO AI">
      <header className="bar"><div className="identity"><span className="mount"/><b>GXGEO AI</b><i/><span className="subtitle">{en?"On-site research assistant":"站内问答助手"}</span></div>
        <div className="windowtools"><span className="status" role="status">{busy?(en?"Preparing answer":"正在整理回答"):(en?"Grounded in site content":"基于站内内容")}</span><i/>
          <button className="win" title={en?"Minimize":"最小化"} aria-label={en?"Minimize":"最小化"} onClick={leave}>−</button>
          <button className="win" title={en?"Close assistant":"关闭助手"} aria-label={en?"Close assistant":"关闭助手"} onClick={leave}>×</button></div></header>
      <div className="layout"><aside className="rail"><button className="newchat" disabled={!ready} onClick={()=>{reset();focusInput()}}><span aria-hidden="true">＋</span>{en?"New chat":"新对话"}</button>
        <p className="rail-intro">{en?"Explore the portal":"探索站内"}</p><div className="railnav">{sideNav.map(([icon,zh,name,path])=><Link prefetch={false} key={path} href={"/"+locale+path}><Icon index={icon}/>{en?name:zh}</Link>)}</div>
        <p className="rail-end">{en?"Start with a question. Return to the source.":"从问题出发，回到原始内容。"}</p></aside>
      <div className="workspace">{!selected?<div className="study-in"><div className="welcome-hero"><p className="eyebrow">GUANGXI · GEO INTELLIGENCE</p>
        <h1>{en?"One question.":"一问之间，"}<strong>{en?"Discover Guangxi.":"洞见广西。"}</strong></h1>
        <p className="lead">{en?"Connect reporting, places and knowledge.":"连接新闻、城市与知识，"}<br/>{en?"Find the evidence behind Guangxi’s industry.":"从站内内容发现产业线索。"}</p></div>
        <div className="welcomebody">{composer}<h2 className="sectionlabel">{en?"Start with a question":"从这些问题开始"}</h2>
          <div className="starters">{starters.map(s=><button key={s.key} className="starter" disabled={!ready} onClick={()=>void ask(questions[s.key][l])}>
            <small><Icon index={s.icon}/>{s.label[l]}<span className="up" aria-hidden="true">↗</span></small><strong>{s.title[l]}</strong></button>)}</div>
          <div className="scope"><span>{en?"Coverage: news, maps, knowledge graph, word cloud and source notes":"回答范围：本站新闻、地图、知识图谱、词云与来源说明"}</span>
            <Link href={`/${locale}/sources#directory`}>{en?"Explore source notes":"浏览来源说明"} ↗</Link></div></div></div>:
        <div className="conversation study-in"><div className="reading"><div className="answercore">
          <div className="crumb">{topicTitles[topic][l]} / {String(state.turns.indexOf(selected)+1).padStart(2,"0")}
            {state.turns.length>1 && <button className="historybtn" aria-expanded={showHistory} onClick={()=>history(v=>!v)}>{en?"Previous turns":"对话记录"} · {state.turns.length}</button>}</div>
          {showHistory && <div className="history">{state.turns.map((turn,i)=><button key={turn.id} aria-pressed={turn.id===selected.id} onClick={()=>{select(turn.id);history(false)}}>{i+1} · {turn.question}</button>)}</div>}
          <h1 className="question">{selected.question}</h1><div className="byline"><span className="mount"/>GXGEO AI <span className="sample">{selected.meta?.dataset ?? (en?"Site Q&A":"站内问答")}</span></div>
          {selected.reply && <AnswerText text={selected.reply}/>}
          {selected.status==="pending" && !selected.reply && <p className="summary" role="status">{selected.meta?(en?"Writing from the materials below…":"已找到站内材料，正在整理回答…"):(en?"Looking up site records…":"正在查询站内记录…")}</p>}
          <div className="factgrid">{selected.references.map((r,i)=><Link prefetch={false} key={r.id} className="fact" href={localizedHref(r.href,locale)}>
            <em>{String(i+1).padStart(2,"0")}</em><Icon index={r.icon}/><span><b>{r.label}</b><small>{r.type==="article"?r.detail.split(" · ").slice(0,2).join(" · "):r.detail}</small></span></Link>)}</div>
          {(selected.status==="error" || selected.status==="stopped") && <p className="notice" role="status">{selected.error || (en?"Answer stopped.":"回答已停止。")}
            <button disabled={busy} onClick={()=>void ask(selected.question,selected.id)}>{en?"Retry":"重试"}</button></p>}
          <div className="answerops">{selected.meta && <button className="evidencebtn" aria-expanded={showEvidence} onClick={()=>evidence(v=>!v)}>
            <Icon index={14}/>{en?"Inspect evidence and dates":"查看出处与核对时间"}</button>}
            {selected.reply && <button className="op" onClick={copyAnswer}><Icon index={15}/>{en?"Copy":"复制回答"}</button>}
            {selected.status==="done" && (["up","down"] as const).map((v,i)=><button key={v} className="op" aria-label={(en?["Helpful","Not helpful"]:["有帮助","帮助不大"])[i]}
              aria-pressed={selected.vote===v} onClick={()=>vote(v)}><Icon index={16+i}/></button>)}</div>
          {showEvidence && selected.meta && <div className="evidencebox"><b>{selected.meta.dataset} · {new Date(selected.meta.asOf).toLocaleString(en?"en-GB":"zh-CN",{timeZone:"Asia/Shanghai",hour12:false})} UTC+8</b>
            {selected.meta.revision && <p>{en?"Version":"版本"} · {selected.meta.revision.slice(0,16)}</p>}
            {selected.references.map(r=><Link prefetch={false} key={r.id} href={localizedHref(r.href,locale)}>{r.label} · {r.detail} ↗</Link>)}</div>}
          {selected.status==="done" && <><h2 className="sectionlabel">{en?"Follow up":"继续追问"}</h2><div className="followups">{followUps(topic).map(k=>
            <button disabled={busy} key={k} onClick={()=>void ask(questions[k][l])}>{questions[k][l]} ↗</button>)}</div></>}
        </div>{composer}<div className="scope">{en?"Scope: portal content · Verify sources on the original page":"回答范围：本站内容 · 来源信息以原始页面为准"}</div></div>
        <Related locale={locale} meta={selected.meta}/></div>}</div></div></section></div>
    <p className="announcer" role="status">{notice}</p></div>;
}
