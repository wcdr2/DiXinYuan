"use client";
import { useState } from "react";
import { cloudWindow } from "@/lib/news-insights";
import type { Locale } from "@/lib/types";

export function SourcePicker({ names, value, locale }: { names: string[]; value: string; locale: Locale }) {
  const zh = locale === "zh";
  return <label className="nr-field">
    <span>{zh ? "来源" : "Source"}</span>
    <input name="source" list="news-source-options" defaultValue={value} autoComplete="off"
      placeholder={zh ? "输入名称，选择机构" : "Type and select a source"}
      onChange={e => {
        const input = e.currentTarget;
        const exact = names.find(name => name.toLowerCase() === input.value.trim().toLowerCase());
        input.setCustomValidity(!input.value.trim() || exact ? "" : (zh ? "请从建议中选择完整机构名称。" : "Choose a full source name from the suggestions."));
        if (exact) input.value = exact;
      }} />
    <datalist id="news-source-options">{names.map(name => <option key={name} value={name} />)}</datalist>
  </label>;
}

export function DateFilter({ from, to, locale, today }: { from?: string; to?: string; locale: Locale; today: string }) {
  const zh = locale === "zh";
  const recent = [7, 30].map(days => ({ days, ...cloudWindow(days, new Date(today + "T12:00:00+08:00")) }));
  const matched = recent.find(w => w.from === from && w.to === to);
  const [mode, setMode] = useState(matched ? String(matched.days) : from || to ? "custom" : "all");
  const [start, setStart] = useState(from || "");
  const [end, setEnd] = useState(to || "");
  const chosen = recent.find(w => String(w.days) === mode);
  return <div className="nr-dates"><label className="nr-field">
    <span>{zh ? "发布时间" : "Published"} · UTC+8</span>
    <select value={mode} onChange={e => setMode(e.target.value)}>
      <option value="all">{zh ? "全部时间" : "Any time"}</option>
      {recent.map(w => <option key={w.days} value={w.days}>{zh ? `近 ${w.days} 天` : `Last ${w.days} days`}</option>)}
      <option value="custom">{zh ? "自定义日期" : "Custom dates"}</option>
    </select></label>
    {mode === "custom" ? <div className="nr-range">
      <label>{zh ? "开始日期" : "From"}<input name="from" type="date" value={start} max={end || undefined} onChange={e => setStart(e.target.value)} /></label>
      <label>{zh ? "结束日期" : "To"}<input name="to" type="date" value={end} min={start || undefined} onChange={e => setEnd(e.target.value)} /></label>
    </div> : chosen ? <><input type="hidden" name="from" value={chosen.from} /><input type="hidden" name="to" value={chosen.to} /></> : null}
  </div>;
}
