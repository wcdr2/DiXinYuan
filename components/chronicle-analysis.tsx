"use client";

import Link from "next/link";
import { useMemo, useState, type KeyboardEvent } from "react";
import { categoryLabels, getArticleHref } from "@/lib/site";
import {
  chartCategories,
  topicDetail,
  topicSummary,
  type Topic,
  type ChronicleDataset,
} from "@/lib/word-chronicle";
import type { Locale } from "@/lib/types";

type Props = {
  locale: Locale;
  dataset: ChronicleDataset;
  summary: ReturnType<typeof topicSummary>;
  topic?: Topic;
  day: string | null;
  growth: boolean;
  newsLink: string;
  detailReturnUrl: (day: string) => string;
  onTopic: (topic: string) => void;
  onDay: (day: string) => void;
  onSort: (growth: boolean) => void;
};

function moveDay(
  event: KeyboardEvent<HTMLButtonElement>,
  index: number,
  dates: string[],
  select: (day: string) => void,
) {
  let target = index;
  if (event.key === "ArrowRight") target = Math.min(dates.length - 1, index + 1);
  else if (event.key === "ArrowLeft") target = Math.max(0, index - 1);
  else if (event.key === "Home") target = 0;
  else if (event.key === "End") target = dates.length - 1;
  else return;
  event.preventDefault();
  select(dates[target]);
  (event.currentTarget.parentElement?.children[target] as HTMLButtonElement)?.focus();
}

export function ChronicleAnalysis({
  locale,
  dataset,
  summary,
  topic,
  day,
  growth,
  newsLink,
  detailReturnUrl,
  onTopic,
  onDay,
  onSort,
}: Props) {
  const zh = locale === "zh";
  const { calendar, peak, companions } = useMemo(
    () => topicDetail(dataset, summary, topic?.id),
    [dataset, summary, topic?.id],
  );
  const active = calendar.find((d) => d.date === day) ?? peak;
  const returnUrl = detailReturnUrl(active.date);
  const [expandedKey, setExpandedKey] = useState("");
  const key = [topic?.id, active.date, returnUrl].join("/");
  const expanded = expandedKey === key;
  const ranked = useMemo(
    () =>
      growth
        ? [...summary.topics].sort((a, b) => b.count - b.previous - (a.count - a.previous) || b.count - a.count)
        : summary.topics,
    [summary.topics, growth],
  );
  const maximum = Math.max(4, Math.ceil(peak.stories.length / 4) * 4);
  const delta = topic ? topic.count - topic.previous : 0;
  const pct = (a: number, b: number) => (b ? ((100 * a) / b).toFixed(1) + "%" : "—");
  const signed = (n: number) => (n > 0 ? "+" + n : String(n));
  const dates = calendar.map((d) => d.date);
  const ticks = [
    0,
    Math.round((dates.length - 1) / 3),
    Math.round((2 * (dates.length - 1)) / 3),
    dates.length - 1,
  ];
  const priority = (title: string, source: string) =>
    Number(title.trim() !== source.trim() && !/^[\d年月日. /-]+$/.test(title.trim()));
  const stories = [...active.stories].sort(
    (a, b) => priority(b.title, b.sourceName) - priority(a.title, a.sourceName),
  );

  return (
    <section id="chronicle" className="wc-chronicle" aria-labelledby="wc-chronicle-title">
      <div className="wc-heading">
        <span className="wc-registration" aria-hidden="true">
          ✣
        </span>
        <h2 id="wc-chronicle-title" tabIndex={-1}>
          {zh ? "热词编年志" : "Topic chronicle"}
        </h2>
        <span className="wc-edition">{zh ? "广西 · 产业报道时间线" : "Guangxi · Reporting timeline"}</span>
        <span className="wc-dates">
          {dataset.from} — {dataset.to} · UTC+8
        </span>
      </div>
      {topic ? (
        <>
          <div className="wc-index">
            <div className="wc-index-terms">
              {ranked.slice(0, 5).map((t) => (
                <button key={t.id} aria-pressed={topic.id === t.id} onClick={() => onTopic(t.id)}>
                  {t.label} <small>{growth ? signed(t.count - t.previous) : t.count}</small>
                </button>
              ))}
            </div>
            <div className="wc-selectors">
              <select
                aria-label={zh ? "排行依据" : "Rank by"}
                value={growth ? "growth" : "count"}
                onChange={(e) => onSort(e.target.value === "growth")}
              >
                <option value="count">{zh ? "按篇数" : "Article count"}</option>
                <option value="growth">{zh ? "按增量" : "Change in count"}</option>
              </select>
              <select
                aria-label={zh ? "全部热词" : "All topics"}
                value=""
                onChange={(e) => {
                  if (e.target.value) onTopic(e.target.value);
                }}
              >
                <option value="">
                  {zh ? "全部热词" : "All topics"} ({ranked.length})
                </option>
                {ranked.map((t, i) => (
                  <option key={t.id} value={t.id}>
                    {i + 1}. {t.label} · {growth ? signed(t.count - t.previous) : t.count}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="wc-timehead">
            <div>
              <p className="wc-label">{zh ? "当前热词" : "Selected topic"}</p>
              <h3>{topic.label}</h3>
            </div>
            <div className="wc-volume">
              <small>{zh ? "本期" : "Current"}</small>
              <strong>{topic.count}</strong>
              <small>{zh ? "篇报道" : "articles"}</small>
            </div>
            <div className="wc-comparison">
              <p>
                {zh ? "上期" : "Previous period"} {topic.previous} ·{" "}
                <b>
                  {zh ? "本期变化" : "Change"} {signed(delta)}
                </b>
              </p>
              <p>
                {zh ? "占本期报道" : "Share this period"} {pct(topic.count, summary.current.length)} ·{" "}
                {zh ? "上期" : "previous"} {pct(topic.previous, summary.previousCount)}
              </p>
            </div>
            <Link className="wc-link" href={newsLink}>
              {zh ? "阅读全部" : "Read all"} {topic.count} {zh ? "篇" : "articles"} ↗
            </Link>
          </div>
          <div className="wc-timebody">
            <div className="wc-calendar">
              <div className="wc-chart-head">
                <h3>{zh ? "报道日历" : "Reporting calendar"}</h3>
                <div className="wc-legend">
                  {chartCategories.map((c) => (
                    <span key={c}>
                      <i className={"wc-color-" + c} />
                      {categoryLabels[locale][c]}
                    </span>
                  ))}
                </div>
              </div>
              <p className="wc-note">
                {zh
                  ? `单日最多 ${peak.stories.length} 篇 · 点击日期查看当日标题与来源。`
                  : `Peak of ${peak.stories.length} articles in one day. Select a date to read its coverage.`}
              </p>
              <div className="wc-plot">
                <div aria-hidden="true" className="wc-y">
                  {[0, 1, 2, 3, 4].map((n) => (
                    <span key={n} style={{ bottom: n * 25 + "%" }}>
                      {(n * maximum) / 4}
                    </span>
                  ))}
                </div>
                <div
                  className="wc-bars"
                  role="group"
                  aria-label={
                    zh
                      ? "按天选择报道，可用左右方向键切换"
                      : "Daily reporting. Use left and right arrow keys to select a day."
                  }
                  style={{ gap: dataset.days === 90 ? "2px" : undefined }}
                >
                  {calendar.map((d, i) => {
                    const label = d.date + " · " + d.stories.length + (zh ? " 篇" : " articles");
                    return (
                      <button
                        key={d.date}
                        title={label}
                        aria-label={label}
                        aria-pressed={d === active}
                        tabIndex={d === active ? 0 : -1}
                        data-count={d.stories.length}
                        onClick={() => onDay(d.date)}
                        onKeyDown={(e) => moveDay(e, i, dates, onDay)}
                      >
                        {chartCategories.map((c) => (
                          <i
                            key={c}
                            className={"wc-color-" + c}
                            style={{ height: (d.byCategory[c] / maximum) * 100 + "%" }}
                          />
                        ))}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="wc-axis" aria-hidden="true">
                {ticks.map((i) => (
                  <span key={i}>{dates[i].slice(5).replace("-", ".")}</span>
                ))}
              </div>
            </div>
            <aside className="wc-dispatch" aria-live="polite">
              <p className="wc-label">{zh ? "选中日期的报道" : "Reporting on the selected date"}</p>
              <div className="wc-dispatch-heading">
                <h3>
                  <time dateTime={active.date}>{active.date.slice(5).replace("-", ".")}</time>
                </h3>
                <b>
                  {stories.length} {zh ? "篇" : "articles"}
                </b>
              </div>
              {stories.length === 0 && (
                <p className="wc-note">
                  {zh ? "当天没有包含这个词的报道。" : "No articles include this topic on this day."}
                </p>
              )}
              {(expanded ? stories : stories.slice(0, 2)).map((a) => (
                <Link
                  key={a.id}
                  prefetch={false}
                  className="wc-story"
                  href={getArticleHref(locale, a) + "?returnTo=" + encodeURIComponent(returnUrl)}
                >
                  <small>
                    {categoryLabels[locale][a.category]} · {a.sourceName}
                  </small>
                  {a.title}
                </Link>
              ))}
              {stories.length > 2 && (
                <button
                  className="wc-text-button"
                  aria-expanded={expanded}
                  onClick={() => setExpandedKey(expanded ? "" : key)}
                >
                  {expanded
                    ? zh
                      ? "收起 ↑"
                      : "Show fewer ↑"
                    : zh
                      ? `展开当天 ${stories.length} 篇 ↓`
                      : `Show all ${stories.length} articles ↓`}
                </button>
              )}
            </aside>
          </div>
          <div className="wc-co">
            <div>
              <h3>{zh ? "同篇出现的主题" : "Topics appearing together"}</h3>
              <p className="wc-note">
                {zh ? "篇数按同一篇新闻同时包含两个词统计。" : "Counts include articles that mention both topics."}
              </p>
            </div>
            <div className="wc-companions">
              {companions.map((t) => (
                <button key={t.id} onClick={() => onTopic(t.id)}>
                  <strong>{t.label}</strong>
                  <small>
                    {t.shared} {zh ? "篇" : "articles"}
                  </small>
                  <i>
                    <span style={{ width: (100 * t.shared) / topic.count + "%" }} />
                  </i>
                </button>
              ))}
              {companions.length === 0 && (
                <p>{zh ? "当前样本没有其他共现词。" : "No other topics appear in this sample."}</p>
              )}
            </div>
          </div>
        </>
      ) : (
        <p className="wc-empty">
          {zh ? "当前栏目和时间范围内暂无可统计的主题。" : "No topics in this category and period."}
        </p>
      )}
    </section>
  );
}
