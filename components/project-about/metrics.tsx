"use client";

import { useEffect, useState } from "react";
import { withLocale } from "@/lib/site";
import type { ProjectOverview } from "@/lib/project-overview";
import type { Locale } from "@/lib/types";
import { metrics } from "./content";
import { AboutDialog } from "./dialog";

export function AboutMetrics({ locale, initial }: { locale: Locale; initial: ProjectOverview }) {
  const [overview, setOverview] = useState(initial);
  const [opened, open] = useState<number | null>(null);
  const [disconnected, setDisconnected] = useState(false);
  const zh = locale === "zh";
  useEffect(() => {
    let active = true;
    let request: AbortController | null = null;
    async function refresh() {
      if (document.hidden || request) return;
      request = new AbortController();
      const timer = window.setTimeout(() => request?.abort(), 10_000);
      try {
        const response = await fetch("/api/project-overview", { cache: "no-store", signal: request.signal });
        if (!response.ok) throw new Error("Overview unavailable");
        const next: ProjectOverview = await response.json();
        if (active) { setOverview(next); setDisconnected(false); }
      } catch {
        if (active) setDisconnected(true);
      } finally { clearTimeout(timer); request = null; }
    }
    const interval = window.setInterval(refresh, 60_000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      active = false; request?.abort(); clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh); window.removeEventListener("focus", refresh);
    };
  }, []);
  const counts = overview.coverage.data;
  const values = [counts.articles, counts.sources, counts.guangxi, overview.graph.data.edges];
  const numbers = new Intl.NumberFormat(zh ? "zh-CN" : "en-GB");
  const dates = new Intl.DateTimeFormat(zh ? "zh-CN" : "en-GB", { timeZone: "Asia/Taipei", dateStyle: "medium", timeStyle: "short" });
  const reading = (i: number) => i === 3 ? overview.graph : overview.coverage;
  function status(i: number) {
    if (reading(i).status === "archive") return zh ? "归档数据" : "Archive";
    if (disconnected || reading(i).status === "stale") return zh ? "上次核对" : "Last check";
    return "";
  }
  const metric = opened === null ? null : metrics[opened];
  const time = opened === null ? null : reading(opened).checkedAt;
  return <div className="data-band" id="overview">
    <div className="metric-head"><span /><h2>{zh ? "项目数据概览" : "Project at a glance"}</h2><span /></div>
    <div className="metrics">{metrics.map((m, i) => <button type="button" className="metric" aria-haspopup="dialog"
      key={m.path} onClick={() => open(i)}><strong>{numbers.format(values[i])}</strong>
      <span>{m.title[locale]}{status(i) && <small className="availability"> · {status(i)}</small>}</span></button>)}</div>
    <a href="#purpose" className="down" aria-label={zh ? "向下浏览" : "Explore below"}><i /><i /></a>
    {metric && opened !== null && <AboutDialog title={metric.title[locale]} locale={locale} kicker="PROJECT DATA / GXGEO" onClose={() => open(null)}>
      <b className="bigmetric">{numbers.format(values[opened])}</b>
      <p>{metric.detail[locale]}{opened === 1 && (zh ? ` 当前公开报道涉及 ${counts.publishers} 个不同的发布来源。`
        : ` The archive includes reporting from ${counts.publishers} distinct publishers.`)}</p>
      <a href={withLocale(locale, metric.path)} className="dialog-link">{metric.action[locale]} ↗</a>
      <p className="stamp">{status(opened) || (zh ? "接口核对" : "API check")}{time && " · " + dates.format(new Date(time)) + " UTC+8"}
        {opened === 3 && overview.graph.data.generatedAt && <><br />{zh ? "快照生成" : "Snapshot generated"} · {dates.format(new Date(overview.graph.data.generatedAt))} UTC+8</>}
        {opened === 3 && overview.graph.data.revision && <><br />{zh ? "图谱版本" : "Graph revision"} · <code title={overview.graph.data.revision}>{overview.graph.data.revision.slice(0, 12)}</code></>}
      </p>
    </AboutDialog>}
  </div>;
}
