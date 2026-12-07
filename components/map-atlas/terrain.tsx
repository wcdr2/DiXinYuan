"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { cities, cityName, imageDir, mapScale } from "@/lib/map-atlas";
import type { Locale } from "@/lib/types";

const palette = ["#182a32", "#27536a", "#4389aa", "#48c0c0"];
const opacity = [0.08, 0.10, 0.13, 0.16];
const normal = { zoom: 1, x: 0, y: 0 };
function clamp(value: number, lower: number, upper: number) {
  return Math.max(lower, Math.min(upper, value));
}
function camera(zoom: number, x: number, y: number) {
  return { zoom, x: clamp(x, 1100 * (1 - zoom), 0), y: clamp(y, 800 * (1 - zoom), 0) };
}
function subscribeGamut(listener: () => void) {
  const query = matchMedia("(color-gamut: p3)");
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}
interface Props {
  locale: Locale; city: string; counts: Record<string, number>; ready: boolean;
  selectCity: (id: string) => void;
}

export function AtlasTerrain({ locale, city, counts, ready, selectCity }: Props) {
  const zh = locale === "zh";
  const selected = cities.find(c => c.id === city);
  const map = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0, edge: 0 });
  const [view, setView] = useState(normal);
  const [tip, setTip] = useState<{ id: string; x: number; y: number } | null>(null);
  const drag = useRef<{ id: number; x: number; y: number; start: typeof view } | null>(null);
  const moved = useRef(false);
  const wide = useSyncExternalStore(subscribeGamut, () => matchMedia("(color-gamut: p3)").matches, () => false);
  const suffix = wide ? "-wide.webp" : ".webp";

  useEffect(() => {
    const svg = map.current;
    const card = svg?.closest(".workspace")?.querySelector(".insight");
    if (!svg || !card) return;
    function measure() {
      const rect = svg!.getBoundingClientRect();
      setSize({ width: rect.width, height: rect.height, edge: card!.getBoundingClientRect().left - rect.left - 1 });
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(svg); observer.observe(card);
    return () => observer.disconnect();
  }, []);

  const scale = Math.min(size.width / 1100, size.height / 800);
  const px = (size.width - 1100 * scale) / 2 + ((selected?.x ?? 0) * view.zoom + view.x) * scale;
  const py = (size.height - 800 * scale) / 2 + ((selected?.y ?? 0) * view.zoom + view.y) * scale;
  const leader = selected && px >= 0 && px < size.width - 8 && py >= 0 && py <= size.height && size.edge > px + 39;
  const start = px + 9;
  const elbow = Math.min(size.edge - 6, start + Math.max(34, (size.edge - start) * 0.34));
  const endY = clamp(py - 43, 42, size.height - 20);
  const scaleWidth = mapScale * scale * view.zoom;
  const km = scaleWidth > 250 ? 25 : scaleWidth > 135 ? 50 : 100;
  function magnify(change: number) {
    const zoom = clamp(view.zoom + change, 1, 2.5);
    setView(camera(zoom, view.x + (selected?.x ?? 550) * (view.zoom - zoom), view.y + (selected?.y ?? 400) * (view.zoom - zoom)));
    setTip(null);
  }
  function hit(target: EventTarget | null) {
    return target instanceof Element ? target.closest("[data-city]")?.getAttribute("data-city") : null;
  }
  function pointerMove(event: ReactPointerEvent<SVGSVGElement>) {
    const held = drag.current;
    if (held && held.id === event.pointerId && scale > 0) {
      const dx = event.clientX - held.x, dy = event.clientY - held.y;
      if (!moved.current && Math.hypot(dx, dy) < 5) return;
      moved.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      setView(camera(held.start.zoom, held.start.x + dx / scale, held.start.y + dy / scale));
      setTip(null);
      return;
    }
    const id = hit(event.target);
    const rect = event.currentTarget.getBoundingClientRect();
    setTip(id ? { id, x: clamp(event.clientX - rect.left + 10, 0, rect.width - 110), y: Math.max(0, event.clientY - rect.top - 31) } : null);
  }
  const countText = (id: string) => ready ? `${counts[id]} ${zh ? "篇" : "articles"}` : "—";
  return <div className="cartography">
    <div className={"atlas-viewport" + (view.zoom > 1 ? " zoomed" : "")}>
      <svg id="geomap" ref={map} viewBox="0 0 1100 800" role="group" aria-label={zh ? "广西十四市交互地图" : "Interactive map of Guangxi's fourteen cities"}
        onPointerDown={event => {
          moved.current = false;
          if (event.button === 0 && view.zoom > 1) drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, start: view };
        }} onPointerMove={pointerMove} onPointerUp={() => { drag.current = null; }}
        onPointerCancel={() => { drag.current = null; setTip(null); }}
        onPointerLeave={() => { setTip(null); if (!moved.current) drag.current = null; }}
        onClick={event => { const id = hit(event.target); if (id && !moved.current) { selectCity(id); setTip(null); } }}>
        <defs><clipPath id="atlas-city-clip">{selected && <path d={selected.path} fillRule="evenodd" />}</clipPath></defs>
        <g transform={`translate(${view.x} ${view.y}) scale(${view.zoom})`}>
          <image id="basemap" href={imageDir + "/terrain-relief-ref" + suffix} width="1100" height="800" aria-hidden="true" />
          {cities.map(c => {
            const n = counts[c.id] || 0, bucket = n === 0 ? 0 : n <= 3 ? 1 : n <= 9 ? 2 : 3;
            return <path key={c.id} className="area" data-city={c.id} d={c.path} fillRule="evenodd"
              fill={palette[bucket]} fillOpacity={opacity[bucket]} role="button" tabIndex={0}
              aria-label={cityName(c.id, locale) + " · " + countText(c.id)} aria-pressed={city === c.id}
              onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectCity(c.id); } }} />;
          })}
          {selected && <g pointerEvents="none">
            <image href={imageDir + "/light-relief-ref" + suffix} clipPath="url(#atlas-city-clip)" width="1100" height="800" />
            <path className="sel-outline" d={selected.path} fill="none" />
          </g>}
          {cities.map(c => <g className={"mark" + (c.id === city ? " selected" : "")} key={c.id} data-city={c.id}
            transform={`translate(${c.x} ${c.y})`} aria-hidden="true">
            {c.id === city && <circle r="13" className="halo" />}
            <circle r={c.id === city ? 7.5 : 4.3} className={c.id === city ? "selpoint" : "point"} />
            <text y={c.id === city ? -20 : -13}>{cityName(c.id, locale)}</text>
          </g>)}
        </g>
      </svg>
      {leader && <svg className="leader" aria-hidden="true"><path d={`M${start} ${py} L${elbow} ${endY} H${size.edge}`} /><circle cx={size.edge} cy={endY} r="2.2" /></svg>}
      {tip && <div className="map-tip" style={{ left: tip.x, top: tip.y }}>{cityName(tip.id, locale)} · {countText(tip.id)}</div>}
    </div>
    <div className="carto-legend"><div className="compass"><span>N</span><i /></div>
      <div className="scale-wrap"><small>{zh ? `约 ${km} 公里` : `≈ ${km} km`}</small><i style={{ width: scaleWidth * km / 100 }} /></div></div>
    <div className="zoom"><button aria-label={zh ? "放大地图" : "Zoom in"} disabled={view.zoom >= 2.5} onClick={() => magnify(.5)}>＋</button>
      <button aria-label={zh ? "缩小地图" : "Zoom out"} disabled={view.zoom <= 1} onClick={() => magnify(-.5)}>−</button>
      <button aria-label={zh ? "复位地图视角" : "Reset zoom"} disabled={view.zoom <= 1} onClick={() => setView(normal)}>⌖</button></div>
    <div className="map-bottom"><button disabled={city === "guangxi" && view.zoom === 1} onClick={() => { setView(normal); selectCity("guangxi"); }}>↢ {zh ? "返回广西总览" : "Guangxi overview"}</button>
      <div className="legend"><span>{zh ? "新闻热度" : "Articles"}</span><i />0<i />1–3<i />4–9<i />10+</div></div>
  </div>;
}
