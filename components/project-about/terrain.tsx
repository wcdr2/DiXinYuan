"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { withLocale } from "@/lib/site";
import type { Locale } from "@/lib/types";
import { cities, layers } from "./content";

const hotspots = [
  ...layers.map(layer => ({ ...layer, kind: "layer", x: 46 })),
  ...cities.map(city => ({ ...city, kind: "city", clip: "", path: "/map?region=" + city.region + "&days=all",
    action: { zh: "查看城市专题地图", en: "Open city map" } })),
];

export function AboutTerrain({ locale, children }: { locale: Locale; children: ReactNode }) {
  const [index, select] = useState<number | null>(null);
  const controls = useRef<(HTMLButtonElement | null)[]>([]);
  const selected = index === null ? null : hotspots[index];
  const link = useRef<HTMLAnchorElement>(null);
  const keyboard = useRef(false);
  const zh = locale === "zh";
  useEffect(() => {
    if (index === null) return;
    if (keyboard.current) link.current?.focus({ preventScroll: true });
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && !document.querySelector("dialog[open]")) {
        select(null);
        controls.current[index!]?.focus({ preventScroll: true });
      }
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [index]);
  return <div className="stage">
    {children}
    <div className={selected?.clip ? "plate is-focused" : "plate"}>
      <img className="relief" src="/imagery/project-about/guangxi-relief.webp" fetchPriority="high"
        alt={zh ? "广西地形与三层悬浮研究图层，标出桂林、柳州、南宁、北海。" : "Guangxi terrain with three research layers and four city markers."} />
      <div className="lit" aria-hidden="true" style={{ clipPath: selected?.clip || undefined }} />
      <div className="map-controls">{hotspots.map((spot, i) => <button type="button" key={spot.title.en}
        ref={button => { controls.current[i] = button; }} className={spot.kind === "city" ? "city" : "maplabel"}
        style={{ left: spot.x + "%", top: spot.y + "%" }} aria-controls="about-inspector" aria-pressed={index === i}
        onClick={event => { keyboard.current = event.detail === 0; select(index === i ? null : i); }}>{spot.title[locale]}</button>)}</div>
    </div>
    <div id="about-inspector" className="inspector" hidden={!selected} aria-live="polite">
      {selected && <>
        <button type="button" className="dismiss" aria-label={zh ? "关闭" : "Close"}
          onClick={() => { select(null); controls.current[index!]?.focus({ preventScroll: true }); }}>×</button>
        <div className="smallcap">{selected.kind === "city" ? "CITY / GUANGXI" : "LAYER / 0" + (index! + 1)}</div>
        <h3>{selected.title[locale]}</h3><p>{selected.detail[locale]}</p>
        <a ref={link} href={withLocale(locale, selected.path)}>{selected.action[locale]} ↗</a>
      </>}
    </div>
    <small className="spatial-note">{zh ? "空间表达示意" : "Spatial illustration"}</small>
  </div>;
}
