"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ChronicleWordField } from "@/components/chronicle-word-field";
import { ChronicleAnalysis } from "@/components/chronicle-analysis";
import { categoryLabels } from "@/lib/site";
import { newsHref } from "@/lib/news-archive";
import { cloudCategories, topicSummary, type ChronicleDataset, type CloudCategory } from "@/lib/word-chronicle";
import type { Locale } from "@/lib/types";

export function WordChronicle({ dataset, locale }: { dataset: ChronicleDataset; locale: Locale }) {
  const zh = locale === "zh",
    pathname = usePathname(),
    search = useSearchParams(),
    router = useRouter();
  const candidate = search.get("category") as CloudCategory;
  const category = cloudCategories.includes(candidate) ? candidate : "all";
  const gx = search.get("guangxi") === "only",
    growth = search.get("sort") === "growth";
  const summary = useMemo(() => topicSummary(dataset, category, gx, locale), [dataset, category, gx, locale]);
  const topic = summary.topics.find((t) => t.id === search.get("topic")) ?? summary.topics[0];
  const hero = useRef<HTMLElement>(null);
  const [full, setFull] = useState(false),
    [theater, setTheater] = useState(false);
  const [pending, startTransition] = useTransition();
  const categoryName = (c: CloudCategory) =>
    c === "all" ? (zh ? "综合词云" : "All topics") : categoryLabels[locale][c];

  function href(changes: Record<string, string | null>, chronicle: boolean) {
    const params = new URLSearchParams(search.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    if (chronicle) params.set("view", "chronicle");
    else params.delete("view");
    return pathname + (params.size ? "?" + params.toString() : "") + (chronicle ? "#chronicle" : "");
  }
  function update(changes: Record<string, string | null>, lower = false) {
    const url = href(changes, lower);
    if (url !== location.pathname + location.search + location.hash) window.history.pushState(null, "", url);
  }
  function changeDays(days: number) {
    startTransition(() => router.push(href({ days: String(days), day: null }, false), { scroll: false }));
  }
  useEffect(() => {
    const changed = () => setFull(document.fullscreenElement === hero.current);
    document.addEventListener("fullscreenchange", changed);
    return () => document.removeEventListener("fullscreenchange", changed);
  }, []);
  useEffect(() => {
    if (!theater) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTheater(false);
    };
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("keydown", escape);
      document.body.style.overflow = previous;
    };
  }, [theater]);
  async function toggleFull() {
    if (theater) {
      setTheater(false);
      return;
    }
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    try {
      await hero.current!.requestFullscreen();
    } catch {
      setTheater(true);
    }
  }
  async function seeChronicle() {
    if (document.fullscreenElement) await document.exitFullscreen();
    setTheater(false);
    update({ topic: topic?.id ?? null }, true);
    requestAnimationFrame(() => {
      document.getElementById("chronicle")?.scrollIntoView();
      document.getElementById("wc-chronicle-title")?.focus({ preventScroll: true });
    });
  }
  const newsLink = newsHref(locale, {
    keyword: topic?.id,
    category,
    guangxi: gx ? "only" : "all",
    from: dataset.from,
    to: dataset.to,
  });
  return (
    <div className="word-atlas" lang={locale}>
      <section
        ref={hero}
        className={"wc-hero" + (theater ? " wc-theater" : "")}
        data-category={category}
        aria-labelledby="wc-title"
        aria-busy={pending}
      >
        <div className="wc-heading">
          <span className="wc-registration" aria-hidden="true">
            ✣
          </span>
          <h1 id="wc-title">{zh ? "词云洞察" : "Word atlas"}</h1>
          <span className="wc-edition">
            {zh ? "广西" : "Guangxi"} · {categoryName(category)}
          </span>
          <span className="wc-dates">
            {dataset.from.replaceAll("-", ".")} — {dataset.to.replaceAll("-", ".")} <i />{" "}
            {zh ? `本期 ${summary.current.length} 篇报道` : `${summary.current.length} articles`}
          </span>
        </div>
        {topic ? (
          <ChronicleWordField
            topics={summary.topics}
            selected={topic.id}
            locale={locale}
            onSelect={(id) => update({ topic: id, day: null })}
          />
        ) : (
          <div className="wc-empty">
            <strong>{zh ? "当前范围暂无可统计的热词" : "No topics in this window"}</strong>
            {dataset.days < 90 && (
              <button onClick={() => changeDays(dataset.days === 7 ? 30 : 90)}>
                {zh ? "扩大到" : "Show"} {dataset.days === 7 ? 30 : 90} {zh ? "天" : "days"} →
              </button>
            )}
          </div>
        )}
        <div className="wc-actions">
          {topic && (
            <>
              <Link className="wc-link" href={newsLink}>
                {zh
                  ? `读「${topic.label}」的 ${topic.count} 篇报道`
                  : `Read ${topic.count} articles on ${topic.label}`}{" "}
                ↗
              </Link>
              <button onClick={seeChronicle}>
                {zh ? "看这个词的报道变化" : "Explore this topic over time"} ↓
              </button>
            </>
          )}
        </div>
        <div className="wc-toolbar">
          <div className="wc-categories" aria-label={zh ? "新闻栏目" : "News categories"}>
            {cloudCategories.map((c) => (
              <button
                key={c}
                aria-pressed={category === c}
                onClick={() => update({ category: c === "all" ? null : c, topic: null, day: null })}
              >
                {categoryName(c)}
              </button>
            ))}
          </div>
          <div className="wc-settings">
            <button
              role="switch"
              aria-checked={gx}
              onClick={() => update({ guangxi: gx ? null : "only", day: null })}
            >
              {zh ? "仅看广西" : "Guangxi only"}
              <i />
            </button>
            <select
              aria-label={zh ? "时间窗口" : "Time window"}
              value={dataset.days}
              disabled={pending}
              onChange={(e) => changeDays(Number(e.target.value))}
            >
              {[7, 30, 90].map((d) => (
                <option value={d} key={d}>
                  {zh ? `近 ${d} 天` : `Last ${d} days`}
                </option>
              ))}
            </select>
            <button aria-pressed={full || theater} onClick={toggleFull}>
              <span aria-hidden="true">⛶</span>{" "}
              {full || theater ? (zh ? "退出全屏" : "Exit fullscreen") : zh ? "全屏查看" : "Fullscreen"}
            </button>
          </div>
        </div>
      </section>
      <ChronicleAnalysis
        locale={locale}
        dataset={dataset}
        summary={summary}
        topic={topic}
        day={search.get("day")}
        growth={growth}
        newsLink={newsLink}
        detailReturnUrl={(day) => href({ topic: topic?.id ?? null, day }, true)}
        onTopic={(id) => update({ topic: id, day: null }, true)}
        onDay={(day) => update({ day }, true)}
        onSort={(enabled) => update({ sort: enabled ? "growth" : null }, true)}
      />
    </div>
  );
}
