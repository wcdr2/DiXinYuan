"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { getSiteNavItems, withLocale } from "@/lib/site";
import type { Locale } from "@/lib/types";
import { portals, steps } from "./content";
import { AboutDialog } from "./dialog";
import { AboutIcon } from "./icon";

export function AboutNavigation({ locale, children }: { locale: Locale; children: ReactNode }) {
  const zh = locale === "zh";
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState("");
  const menuButton = useRef<HTMLButtonElement>(null);
  const step = Number(useSearchParams().get("step"));
  const suffix = Number.isInteger(step) && step >= 1 && step <= steps.length ? "?step=" + step : "";
  useEffect(() => {
    if (!menu) return;
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") { setMenu(false); menuButton.current?.focus(); }
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [menu]);
  const term = query.trim().toLowerCase();
  const matches = portals.filter(p => [p.title.zh, p.title.en, p.summary.zh, p.summary.en]
    .some(label => label.toLowerCase().includes(term)));
  return (
    <header className="topbar">
      {children}
      <nav id="about-nav" className={menu ? "navlinks open" : "navlinks"} aria-label={zh ? "网站板块" : "Site navigation"}>
        {getSiteNavItems(locale).map(item => <a key={item.section} href={item.href}
          aria-current={item.section === "about" ? "page" : undefined}>{item.label}</a>)}
      </nav>
      <div className="tools">
        <div className="langs" aria-label={zh ? "语言" : "Language"}>
          {(["zh", "en"] as const).map(lang => <a key={lang} hrefLang={lang} lang={lang} aria-current={lang === locale}
            href={withLocale(lang, "/about") + suffix + (suffix ? "#process" : "")}>{lang === "zh" ? "中文" : "EN"}</a>)}
        </div>
        <button type="button" className="iconbtn" aria-label={zh ? "站内搜索" : "Search the portal"}
          onClick={() => { setMenu(false); setQuery(""); setSearch(true); }}><AboutIcon name="search" /></button>
        <button ref={menuButton} type="button" className="iconbtn menubtn" aria-label={zh ? "网站导航" : "Site menu"}
          aria-expanded={menu} aria-controls="about-nav" onClick={() => setMenu(!menu)}><AboutIcon name="menu" /></button>
      </div>
      {search && <AboutDialog locale={locale} kicker="SITE SEARCH" title={zh ? "搜索站内内容" : "Search the portal"} onClose={() => setSearch(false)}>
        <form className="searchform" role="search" action={withLocale(locale, "/news")}>
          <input autoFocus name="query" type="search" aria-label={zh ? "搜索词" : "Search terms"} value={query}
            placeholder={zh ? "输入模块名或新闻关键词" : "Module or news keyword"} onChange={event => setQuery(event.target.value)} />
          <button className="btn primary" type="submit">{zh ? "搜索新闻" : "Search news"}</button>
        </form>
        <div className="searchresults">{matches.map(p => <a key={p.path} href={withLocale(locale, p.path)}>{p.title[locale]} <span>↗</span></a>)}
          {matches.length === 0 && <p>{zh ? "按回车在新闻资料库检索。" : "Press Enter to search the news archive."}</p>}</div>
      </AboutDialog>}
    </header>
  );
}
