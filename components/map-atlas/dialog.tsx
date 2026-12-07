"use client";

import { useEffect, useRef, useState } from "react";
import { belongsToCity, cities, cityName, countModes, modes, shortTitle } from "@/lib/map-atlas";
import type { AtlasRow } from "@/lib/map-atlas-runtime";
import type { Locale } from "@/lib/types";

export type AtlasDialogKind = "compare" | "data" | "search";
interface Props {
  kind: AtlasDialogKind; locale: Locale; rows: AtlasRow[]; city: string; period: string; close: () => void;
}
export function AtlasDialog({ kind, locale, rows, city, period, close }: Props) {
  const zh = locale === "zh";
  const ref = useRef<HTMLDialogElement>(null);
  const firstCity = cities.some(c => c.id === city) ? city : "guilin";
  const [left, setLeft] = useState(firstCity);
  const [right, setRight] = useState(firstCity === "nanning" ? "liuzhou" : "nanning");
  useEffect(() => { ref.current?.showModal(); }, []);
  const labels = zh ? { compare: "城市对读", data: "地形与统计说明", search: "搜索站内新闻" } :
    { compare: "Compare cities", data: "Map and data sources", search: "Search the news archive" };
  const a = countModes(rows.filter(row => belongsToCity(row, left)));
  const b = countModes(rows.filter(row => belongsToCity(row, right)));
  const max = Math.max(a.all, b.all, 1);
  return <dialog ref={ref} aria-labelledby="atlas-modal-title" onClose={close} onClick={event => {
    if (event.target !== event.currentTarget) return;
    const r = event.currentTarget.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) ref.current?.close();
  }}>
    <div className="dialog-head"><h2 id="atlas-modal-title">{labels[kind]}</h2><button aria-label={zh ? "关闭窗口" : "Close"} onClick={() => ref.current?.close()}>×</button></div>
    {kind === "search" && <form className="news-search" action={`/${locale}/news`}><label htmlFor="atlas-query">{zh ? "关键词、来源或标题" : "Keyword, source or title"}</label>
      <div><input autoFocus id="atlas-query" name="query" type="search" required /><button>{zh ? "搜索" : "Search"} ↗</button></div></form>}
    {kind === "compare" && <><div className="pair">{[left, right].map((id, i) => <label key={i}>{zh ? (i ? "城市二" : "城市一") : (i ? "Second city" : "First city")}
      <select value={id} onChange={e => (i ? setRight : setLeft)(e.target.value)}>
        {cities.filter(c => c.id !== (i ? left : right)).map(c => <option key={c.id} value={c.id}>{cityName(c.id, locale)}</option>)}</select></label>)}</div>
      <p>{period} · {zh ? "相同时段的收录篇数" : "Articles in the same period"}</p>
      {modes.map(mode => <div key={mode} className="duo"><h3>{shortTitle[locale][mode]}<small>{cityName(left, locale)} {a[mode]} / {cityName(right, locale)} {b[mode]}</small></h3>
        <i><b style={{ width: 100 * a[mode] / max + "%" }} /></i><i><b style={{ width: 100 * b[mode] / max + "%" }} /></i></div>)}</>}
    {kind === "data" && <><h3>{zh ? "新闻与时间" : "News and dates"}</h3>
      <p>{zh ? "新闻来自本站新闻资料库，按 UTC+8 的发布日期和地区标签筛选。跨市报道可在多个城市出现，全区按新闻 ID 去重。市级定位报道至少带一个市级标签，广西相关报道还包含仅定位至全区的记录。" :
        "Stories use the site's news archive, UTC+8 publication dates and region tags. A story can appear in several cities and counts once across Guangxi. Region-wide coverage also includes stories without a city tag."}</p>
      <p>{zh ? "浏览期间每 5 秒核对一次本站数据，更新受站内缓存刷新时间影响。同步中断时显示上次成功核对的时间。" :
        "While visible, the map checks the site every five seconds. Site caching affects when new records appear. During an interruption the last successful check stays visible."}</p>
      <h3>{zh ? "图谱与关键词" : "Graph and keywords"}</h3><p>{zh ? "市域图谱实体按十四市关联实体去重，不含城市自身的中心节点。主体节点与所选城市图谱中的主体层一致。关键词沿用站内别名字典，每篇报道对同一词只计一次。" :
        "Graph entities are deduplicated across cities, excluding each city's own center node. Subject counts use the city graph's subject layer. Keyword aliases follow the site dictionary and count once per story."}</p>
      <h3>{zh ? "地形与配图" : "Terrain and imagery"}</h3><p><a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Mapzen Terrain Tiles</a> · <a href="https://datav.aliyun.com/portal/school/atlas/area_selector" target="_blank" rel="noopener">DataV Atlas</a></p>
      <p>{zh ? "浮雕使用数字高程和市界数据，比例尺按北纬 24° 估算。十四幅城市风景图用于标识地区。" :
        "The relief uses elevation and boundary data. Scale is approximate at 24° N. Fourteen city illustrations identify the regions."}</p></>}
  </dialog>;
}
