"use client";

import { useState } from "react";
import { cities, cityName, modeTitle, type AtlasSelection, type mapStats } from "@/lib/map-atlas";
import { newsHref } from "@/lib/news-archive";
import { withLocale } from "@/lib/site";
import type { Locale, MapMode } from "@/lib/types";
import { AtlasIcon, photoStyle } from "./shared";

interface Props {
  locale: Locale; sel: AtlasSelection; stats: ReturnType<typeof mapStats>; ready: boolean;
  name: string; title: string; summary: string; wordLabel: string;
  change: (patch: Partial<AtlasSelection>) => void; compare: () => void; back: () => void;
}
const categories = ["technology", "enterprise", "policy"] as const;
const tabs: MapMode[] = ["all", ...categories];

export function AtlasArchive({ locale, sel, stats, ready, name, title, summary, wordLabel, change, compare, back }: Props) {
  const zh = locale === "zh";
  const [limit, setLimit] = useState(5);
  const isCity = cities.some(c => c.id === sel.city);
  const href = newsHref(locale, { guangxi: "only", region: isCity ? sel.city : undefined, category: sel.mode,
    from: stats.from || undefined, to: stats.from ? stats.date : undefined, keyword: sel.word || undefined });
  return <section className="desk" id="atlas-archive" aria-labelledby="atlas-archive-title"><div className="desk-inner">
    <div className="desk-top"><div><span className="eyebrow">GUANGXI · CITY ARCHIVE</span>
      <h2 id="atlas-archive-title">{name} · {isCity ? (zh ? "城市报道档案" : "City archive") : (zh ? "区域报道档案" : "Regional archive")}</h2></div>
      <button className="back" onClick={back}>↑ {zh ? "回到专题地图" : "Back to map"}</button></div>
    <div className="archive"><aside className="archive-side">
      <div className="archive-image" style={photoStyle(sel.city)}><div><small>{zh ? "城市索引 / GUANGXI" : "GUANGXI / CITY INDEX"}</small><strong>{name}{isCity && zh && " / " + cityName(sel.city, "en").toUpperCase()}</strong></div></div>
      <label className="city-select">{zh ? "切换地区" : "Region"}<select value={sel.city} onChange={e => change({ city: e.target.value, panel: "archive" })}>
        <option value="guangxi">{zh ? "广西总览" : "Guangxi overview"}</option>
        {cities.map(city => <option key={city.id} value={city.id}>{cityName(city.id, locale)}</option>)}
        <option value="unplaced">{cityName("unplaced", locale)}</option></select></label>
      <h3>{title}</h3><p>{summary}</p><h4>{zh ? "本期报道构成" : "Coverage by topic"}</h4>
      {categories.map(mode => <div key={mode} className="composition"><span>{modeTitle[locale][mode]}</span><i><b style={{ width: (100 * stats.categories[mode] / Math.max(stats.categories.all, 1)) + "%" }} /></i>
        <strong>{ready ? stats.categories[mode] : "—"}{zh && " 篇"}</strong></div>)}
      <button className="compare-btn" onClick={compare}><AtlasIcon name="chart" />{zh ? "城市对读" : "Compare cities"} <span>↗</span></button></aside>
      <div className="reader"><div className="reader-head"><h3>{zh ? "报道目录" : "Articles"}</h3>
        <label>{zh ? "统计时段" : "Period"}<select value={sel.days} onChange={e => change({ days: e.target.value as AtlasSelection["days"], panel: "archive" })}>
          <option value="30">{zh ? "近 30 天" : "Last 30 days"}</option><option value="90">{zh ? "近 90 天" : "Last 90 days"}</option><option value="all">{zh ? "全部时间" : "All time"}</option>
        </select></label></div>
        <div className="read-tabs">{tabs.map(mode => <button key={mode} aria-pressed={sel.mode === mode} onClick={() => change({ mode, panel: "archive" })}>
          {mode === "all" ? (zh ? "全部报道" : "All articles") : modeTitle[locale][mode]}</button>)}</div>
        <div className="read-status"><span>{ready ? <>{stats.from ? stats.from + " — " + stats.date : (zh ? "全部时间" : "All time")}　/　{stats.shown.length} {zh ? "篇 · 由新到旧" : "articles · newest first"}</> : (zh ? "等待读取本站数据" : "Waiting for site data")}</span>
          {sel.word && <button onClick={() => change({ word: "", panel: "archive" })}>{wordLabel} ×</button>}
          {ready && sel.city !== "unplaced" && <a href={href} target="_blank" rel="noopener">{zh ? "在本站新闻库查看" : "View in news archive"} ↗</a>}</div>
        {stats.shown.slice(0, limit).map(row => {
          const ids = isCity ? [sel.city] : Object.keys(row.evidence);
          const why = ids.length ? (zh ? "地区标签 · " : "Region tag · ") + ids.map(id => cityName(id, locale)).join(" / ") : (zh ? "仅定位到广西" : "Guangxi only");
          return <a key={row.id} className="story" href={withLocale(locale, "/news/" + encodeURIComponent(row.segment))}
            target="_blank" rel="noopener"><div className="story-meta"><time dateTime={row.date}>{row.date}</time><span className="tag">{modeTitle[locale][row.cat]}</span></div>
            <h4>{row.title}</h4><div className="story-info"><span>{row.source}</span><span>{why}</span></div><span className="arrow">↗</span></a>;
        })}
        {ready && !stats.shown.length && <div className="empty">{zh ? "当前条件下暂无收录报道。" : "No articles match these filters."}
          <button onClick={() => change({ city: "guangxi", mode: "all", days: "all", word: "", panel: "archive" })}>{zh ? "查看广西全时段综合报道" : "Read all Guangxi articles"} →</button></div>}
        {limit < stats.shown.length && <button className="more" onClick={() => setLimit(n => n + 8)}>{zh ? `继续阅读 · 还有 ${stats.shown.length - limit} 篇` : `Show more · ${stats.shown.length - limit} remaining`} ↓</button>}
      </div></div>
    <div className="desk-foot"><b>GX<span>GEO</span></b><span>{zh ? "广西地球信息产业发展研究" : "Guangxi Geospatial Industry Research"}</span>
      {ready && <button onClick={() => change({ city: "unplaced", word: "", panel: "archive" })}>{zh ? `仅定位到全区的报道 · ${stats.unplaced} 篇` : `Region-only coverage · ${stats.unplaced} articles`} →</button>}</div>
  </div></section>;
}
