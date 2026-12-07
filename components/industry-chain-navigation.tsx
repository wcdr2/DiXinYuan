"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { getSiteNavItems } from "@/lib/site";
import type { Locale } from "@/lib/types";

export function IndustryChainNavigation({ locale }: { locale: Locale }) {
  const zh = locale === "zh";
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const siteLinks = getSiteNavItems(locale, ["home", "sources", "about"]);
  const groups = [
    { label: zh ? "内容与分析" : "Content and analysis", items: getSiteNavItems(locale,
      ["news", "wordCloud", "industryChain", "map", "graph", "topicOne", "aiKnowledgeBase"]) },
    { label: zh ? "站点信息" : "Site information", items: siteLinks },
  ];

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !container.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  function closePanel() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  return (
    <nav className="module-jump" aria-label={zh ? "全站导航" : "Site navigation"} ref={container}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={event => {
        if (open && event.key === "Escape") {
          event.preventDefault();
          closePanel();
        }
      }}>
      <Link className="home-link" href={siteLinks[0].href}>{siteLinks[0].label}</Link>
      <button className="module-trigger" ref={trigger} type="button" aria-expanded={open}
        aria-controls={panelId} onClick={() => setOpen(!open)}>
        <i className="nav-tiles" aria-hidden="true" />
        {zh ? "全部板块" : "All sections"}
        <i className="nav-chevron" aria-hidden="true" />
      </button>
      <div className="module-list" id={panelId} hidden={!open}>
        {groups.map(group => (
          <div className="module-group" key={group.label}>
            <h2>{group.label}</h2>
            <div className="module-grid">
              {group.items.map(item => {
                const current = item.section === "industryChain";
                const suffix = current
                  ? <small>{zh ? "当前" : "Current"}</small>
                  : <span className="nav-arrow" aria-hidden="true">{item.external ? "↗" : "›"}</span>;
                return item.external ? (
                  <a href={item.href} key={item.section}>{item.label}{suffix}</a>
                ) : (
                  <Link href={item.href} key={item.section} aria-current={current ? "page" : undefined}
                    onClick={closePanel}>{item.label}{suffix}</Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </nav>
  );
}
