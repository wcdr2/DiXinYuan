"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { cities, cityName, cityPhoto, mapStats, modes, modeTitle, readSelection, selectionHref, shortTitle, type AtlasSelection } from "@/lib/map-atlas";
import type { AtlasSnapshot } from "@/lib/map-atlas-runtime";
import { getDictionary, getSiteNavItems, withLocale } from "@/lib/site";
import type { Locale } from "@/lib/types";
import { AtlasArchive } from "./archive";
import { AtlasDialog, type AtlasDialogKind } from "./dialog";
import { useLiveAtlas } from "./live";
import { AtlasIcon, modeIcons, photoStyle } from "./shared";
import { AtlasTerrain } from "./terrain";

const syncClock = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Taipei", year: "numeric", month: "2-digit",
  day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });

function CitySearch({ locale, counts, select }: { locale: Locale; counts: Record<string, number>; select: (id: string) => void }) {
  const zh = locale === "zh";
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const items = cities.filter(city => city.name.includes(value.trim().replace(/市$/, "")) || city.en.toLowerCase().includes(value.trim().toLowerCase()));
  const results = useRef<HTMLDivElement>(null);
  function pick(id: string) { select(id); setValue(""); setOpen(false); }
  return <div className="searchbox" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
    onKeyDown={e => { if (e.key === "Escape") setOpen(false); }}>
    <label htmlFor="atlas-find-city"><AtlasIcon name="search" />{zh ? "城市检索" : "Find a city"}</label>
    <div className="search-field"><input id="atlas-find-city" type="search" autoComplete="off" aria-controls="atlas-city-matches"
      placeholder={zh ? "搜索广西城市 / 拼音" : "City name or pinyin"} value={value} onFocus={() => setOpen(true)}
      onChange={e => { setValue(e.target.value); setOpen(true); }} onKeyDown={e => {
        if (!open || !items.length) return;
        if (e.key === "Enter") { e.preventDefault(); pick(items[0].id); }
        if (e.key === "ArrowDown") { e.preventDefault(); results.current?.querySelector("button")?.focus(); }
      }} /><span aria-hidden="true">⌕</span></div>
    <div id="atlas-city-matches" ref={results} className="results" hidden={!open}>
      {items.map(c => <button key={c.id} onClick={() => pick(c.id)}>{cityName(c.id, locale)}<small>{counts[c.id]} {zh ? "篇" : "articles"}</small></button>)}
      {!items.length && <p>{zh ? "未找到匹配的广西城市" : "No matching city"}</p>}</div></div>;
}

export function AtlasExplorer({ locale, initial }: { locale: Locale; initial: AtlasSnapshot | null }) {
  const query = useSearchParams();
  const sel = useMemo(() => readSelection(query), [query]);
  const { data, checked, online } = useLiveAtlas(initial);
  const stats = useMemo(() => mapStats(data, sel), [data, sel]);
  const [dialog, setDialog] = useState<AtlasDialogKind | null>(null);
  const zh = locale === "zh", dict = getDictionary(locale);
  const region = data?.regions.find(r => r.id === sel.city);
  const isCity = cities.some(c => c.id === sel.city);
  const name = cityName(sel.city, locale);
  const totalLabel = (n: number) => data ? n : "—";
  const atProvince = sel.city === "guangxi";
  const period = sel.days === "all" ? (zh ? "全部时间" : "All time") : (zh ? `近 ${sel.days} 天` : `Last ${sel.days} days`);
  const title = isCity ? (zh ? name + "产业观察" : name + " industry watch") :
    (atProvince ? (zh ? "广西十四市产业观察" : "Guangxi industry watch") : (zh ? "仅定位到广西的报道" : "Guangxi-wide coverage"));
  const summary = isCity ? (zh ? region?.summary : region?.summaryEn) || "" : atProvince ?
    (zh ? "汇集网站新闻资料库中的广西相关报道，包含仅定位到全区的记录。跨市报道在全区总数中计入一次。" : "Guangxi coverage from the site news archive. Each story is counted once across the region.") :
    (zh ? "这些报道已收录至广西新闻库，尚无市级地区标签。" : "These Guangxi stories have no city-level tag.");
  const rank = [...cities].sort((a, b) => stats.counts[b.id] - stats.counts[a.id] || a.name.localeCompare(b.name, "zh")).slice(0, 8);
  const highest = Math.max(1, ...Object.values(stats.counts));
  const graph = withLocale(locale, "/knowledge-graph?region=" + (isCity ? sel.city : "guangxi"));
  const langHref = selectionHref(zh ? "en" : "zh", sel);
  const archiveKey = [sel.city, sel.mode, sel.days, sel.word].join("/");
  function change(patch: Partial<AtlasSelection>) {
    const next = { ...sel, ...patch };
    if (patch.word === undefined && (next.city !== sel.city || next.mode !== sel.mode || next.days !== sel.days)) next.word = "";
    if (next.city === sel.city && next.mode === sel.mode && next.days === sel.days && next.panel === sel.panel && next.word === sel.word) return;
    window.history.pushState(null, "", selectionHref(locale, next));
  }
  function scrollToPanel(panel: AtlasSelection["panel"], instant = false) {
    const behavior = instant || matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
    if (panel === "archive") document.getElementById("atlas-archive")?.scrollIntoView({ behavior, block: "start" });
    else window.scrollTo({ top: 0, behavior });
  }
  useEffect(() => {
    // Restore the correct screen on direct links and on browser back/forward.
    if (readSelection(new URLSearchParams(location.search)).panel === "archive") scrollToPanel("archive", true);
    const restore = () => requestAnimationFrame(() => scrollToPanel(readSelection(new URLSearchParams(location.search)).panel, true));
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  function openPanel(panel: AtlasSelection["panel"], patch: Partial<AtlasSelection> = {}) {
    change({ ...patch, panel }); scrollToPanel(panel);
  }
  function pickCity(city: string) {
    change({ city, panel: "map", word: "" });
    if (window.innerWidth > 1050) scrollToPanel("map", true);
  }
  const syncStatus = checked ? (online ? (zh ? "已同步" : "Synced") : (zh ? "同步中断 · 上次同步" : "Offline · last synced"))
    + " " + syncClock.format(new Date(checked)) + " (UTC+8)" : (zh ? "等待读取本站数据" : "Waiting for site data");

  return <div className="spatial-atlas" lang={zh ? "zh-CN" : "en"}>
    <header className="atlas-nav"><Link href={withLocale(locale)} className="brand"><strong>GX<i>GEO</i></strong>
      <span><b>{dict.siteName}</b><small>{dict.siteTagline}</small></span></Link>
      <nav aria-label={zh ? "网站导航" : "Site navigation"}>{getSiteNavItems(locale).map(item =>
        item.section === "map" ? <a key={item.section} href={selectionHref(locale, { ...sel, panel: "map" })} aria-current="page"
          onClick={e => { e.preventDefault(); openPanel("map"); }}>{item.label}</a> :
        item.external ? <a key={item.section} href={item.href}>{item.label}</a> : <Link key={item.section} href={item.href}>{item.label}</Link>)}</nav>
      <div className="utilities"><button aria-label={zh ? "搜索站内新闻" : "Search news"} onClick={() => setDialog("search")}><AtlasIcon name="search" /></button>
        <Link href={langHref} hrefLang={zh ? "en" : "zh"} aria-label={zh ? "English" : "中文"}>中文 / EN</Link></div></header>
    <section className="first" aria-labelledby="atlas-title"><div className="landscape" />
      <div className="headline"><div className="mast"><span className="eyebrow">GUANGXI · SPATIAL INTELLIGENCE</span>
        <h1 id="atlas-title">{zh ? "广西地球信息产业专题地图" : "Guangxi Geospatial Industry Atlas"}</h1>
        <p>{zh ? "以城市为入口，洞见产业、技术与政策的空间脉动" : "Explore industry, technology and policy across Guangxi's cities"}</p></div>
        <div className="metrics"><div><b>{cities.length}</b><span>{zh ? "覆盖区域" : "Cities"}</span></div>
          <div><b>{totalLabel(stats.total - stats.unplaced)}</b><span>{zh ? "市级定位报道" : "City-tagged stories"}</span></div>
          <div><b>{data?.graph.linked ?? "—"}</b><span>{zh ? "市域图谱实体" : "City graph entities"}</span></div></div></div>
      <div className="workspace"><aside className="rail"><div className="rail-group"><h2><AtlasIcon name="layers" />{zh ? "专题模式" : "Topics"}</h2>
        <div className="modes">{modes.map(mode => <button key={mode} aria-pressed={sel.mode === mode} onClick={() => change({ mode, panel: "map" })}>
          <AtlasIcon name={modeIcons[mode]} />{modeTitle[locale][mode]}</button>)}</div></div>
        <div className="scope"><div className="scope-head"><AtlasIcon name="book" /><strong>{zh ? "广西总览" : "Guangxi"}</strong><small>{shortTitle[locale][sel.mode]} · {period}</small></div>
          <div className="mini-metrics"><div><b>{totalLabel(Object.values(stats.counts).filter(Boolean).length)}</b><small>{zh ? "有报道城市" : "Cities with news"}</small></div>
            <div><b>{totalLabel(stats.total)}</b><small>{zh ? "广西相关报道" : "Guangxi articles"}</small></div></div></div>
        <div className="rank-block"><div className="rail-head"><h2><AtlasIcon name="chart" />{zh ? "重点区域" : "City ranking"}</h2><small>{zh ? "关联新闻 · 篇" : "Articles"}</small></div>
          <div className="ranks">{rank.map(c => <button key={c.id} className="rank" onClick={() => pickCity(c.id)} aria-pressed={sel.city === c.id}>
            <span>{cityName(c.id, locale)}</span><i><b style={{ width: 100 * stats.counts[c.id] / highest + "%" }} /></i><span>{totalLabel(stats.counts[c.id])}</span></button>)}</div></div>
        <CitySearch locale={locale} counts={stats.counts} select={pickCity} /></aside>
        <AtlasTerrain city={sel.city} counts={stats.counts} ready={!!data} locale={locale} selectCity={pickCity} />
        <article className="insight" aria-labelledby="atlas-place"><div className="insight-photo" style={photoStyle(sel.city)}>
          <div><span className="card-kicker">{isCity ? (zh ? "已选城市" : "Selected city") : (zh ? "全区视图" : "Regional view")} <i>/ {isCity ? "CITY INSIGHT" : "REGIONAL INSIGHT"}</i></span>
            <h2 id="atlas-place"><b>{name}</b>{zh && <small>{isCity ? cityName(sel.city, "en").toUpperCase() : "GUANGXI"}</small>}</h2></div></div>
          <div className="insight-content"><div className="topic"><h3 title={title}>{title}</h3><p title={summary}>{summary}</p></div>
            <div className="statline">{modes.map(mode => <button key={mode} aria-pressed={mode === sel.mode}
              aria-label={modeTitle[locale][mode] + " · " + totalLabel(stats.categories[mode])} onClick={() => change({ mode, panel: "map" })}>
              <b>{totalLabel(stats.categories[mode])}</b><small>{mode === "all" ? (zh ? "关联新闻" : "Articles") : shortTitle[locale][mode]}</small></button>)}</div>
            {isCity && <a className="entity-counter" href={graph + "&class=subject"} target="_blank" rel="noopener"><b>{data?.graph.subjectsByCity[sel.city] ?? "—"}</b> {zh ? "主体节点" : "Subject nodes"} <em>↗</em></a>}
            <div className="keyarea"><h3><AtlasIcon name="tag" />{zh ? "高频关键词" : "Frequent keywords"}</h3><div id="keywords">
              {stats.words.map(([word, n]) => <button key={word} title={(data?.wordLabels[word] || word) + " · " + n} onClick={() => openPanel("archive", { word })}>{data?.wordLabels[word] || word}</button>)}
              {data && !stats.words.length && <small>{zh ? "本期暂无关键词" : "No keywords in this period"}</small>}</div></div>
            <div className="city-actions"><button className="primary" onClick={() => openPanel("archive", { word: "" })}>{isCity ? (zh ? "查看城市新闻" : "Read city news") : (zh ? "查看区域新闻" : "Read regional news")} ↗</button>
              {sel.city !== "unplaced" && <a href={graph} target="_blank" rel="noopener">{isCity ? (zh ? "探索城市图谱" : "City graph") : (zh ? "探索全区图谱" : "Regional graph")} ↗</a>}</div>
          </div></article></div>
      <div className="ticker"><div className="ticker-label"><b>{name} · {zh ? "最新相关文章" : "Latest stories"}</b><button onClick={() => openPanel("archive", { word: "" })}>{zh ? "查看全部" : "View all"} ↗</button></div>
        <div className="latest">{stats.articles.slice(0, 2).map(row => {
          const img = isCity ? sel.city : Object.keys(row.evidence)[0] || "guangxi";
          return <article key={row.id}><picture><source media="(color-gamut: p3)" srcSet={cityPhoto(img, true)} /><img alt="" src={cityPhoto(img)} /></picture>
            <a href={withLocale(locale, "/news/" + encodeURIComponent(row.segment))} target="_blank" rel="noopener"><span className="tag">{modeTitle[locale][row.cat]}</span>
              <strong title={row.title}>{row.title}</strong><small title={row.source}>{row.source}　/　{row.date}</small></a></article>;
        })}{!stats.articles.length && <small>{data ? (zh ? "当前条件下暂无收录报道。" : "No articles match these filters.") : (zh ? "等待读取本站数据" : "Waiting for site data")}</small>}</div></div>
      <div className="footline"><span>{zh ? "地图数据" : "Map data"} <b>{syncStatus}</b></span><i /><span>{zh ? "公开来源 · 原文可追溯" : "Public sources · linked records"}</span><i /><span>{zh ? "悬停查看篇数 · 点击锁定城市" : "Hover for counts · select a city"}</span>
        <button onClick={() => setDialog("data")}>{zh ? "地形与统计说明" : "Map and data sources"} ↗</button></div>
    </section>
    <AtlasArchive key={archiveKey} locale={locale} sel={sel} stats={stats} ready={!!data} name={name} title={title} summary={summary}
      wordLabel={data?.wordLabels[sel.word] || sel.word} change={change} compare={() => setDialog("compare")} back={() => openPanel("map")} />
    {dialog && <AtlasDialog kind={dialog} locale={locale} rows={stats.period} city={sel.city} period={period} close={() => setDialog(null)} />}
  </div>;
}
