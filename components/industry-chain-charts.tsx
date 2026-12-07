import { Fragment, useState } from "react";
import type { IndustryChainDashboard, IndustryChainTrendPoint, Locale } from "@/lib/types";
import boundaries from "@/datasets/config/guangxi-chain-boundaries.json";

type PlotProps = {
  series: IndustryChainTrendPoint[];
  year: number;
  onYear: (year: number) => void;
  sentiment?: boolean;
  label: string;
};

export function TrendPlot({ series, year, onYear, sentiment, label }: PlotProps) {
  const w = sentiment ? 246 : 300,
    h = sentiment ? 116 : 152;
  const left = sentiment ? 30 : 39,
    right = w - 13,
    top = 10,
    bottom = h - 24;
  const years = series.map((d) => d.year);
  const first = years[0],
    last = years.at(-1) ?? first;
  const x = (n: number) =>
    first === last ? (right + left) / 2 : left + ((n - first) / (last - first)) * (right - left);
  const values = series
    .flatMap((d) => [d.actual, d.predicted])
    .filter((v): v is number => typeof v === "number");
  if (!series.length || (!sentiment && !values.length)) return <span className="unavailable">—</span>;
  const pad = Math.max(1, (Math.max(...values) - Math.min(...values)) * 0.13);
  const min = sentiment ? 0 : Math.max(0, Math.min(...values) - pad);
  const max = sentiment ? 100 : Math.max(...values) + pad;
  const y = (v: number) => bottom - ((v - min) / (max - min)) * (bottom - top);
  type Point = { year: number; value: number };
  function points(key: keyof Omit<IndustryChainTrendPoint, "year">, rows = series): Point[] {
    return rows.flatMap((row) => (typeof row[key] === "number" ? [{ year: row.year, value: row[key] }] : []));
  }
  const actual = points("actual"),
    forecast = points("predicted");
  const lines: { points: Point[]; color: string; forecast?: boolean }[] = [];
  if (sentiment) {
    const observed = series.filter((d) => d.actual != null),
      future = series.filter((d) => d.actual == null && d.predicted != null);
    for (const [key, color] of [
      ["sentimentPositive", "#76e5d5"],
      ["sentimentNeutral", "#a6c9e9"],
      ["sentimentNegative", "#e7a28a"],
    ] as const) {
      lines.push(
        { points: points(key, observed), color },
        { points: points(key, [...observed.slice(-1), ...future]), color, forecast: true },
      );
    }
  } else {
    lines.push(
      { points: actual, color: "#79e9da" },
      { points: forecast.length ? [...actual.slice(-1), ...forecast] : [], color: "#73b9ed", forecast: true },
    );
  }
  // The tick labels fit inside the viewBox, including the first and last years.
  return (
    <svg role="img" aria-label={label} viewBox={["0 0", w, h].join(" ")}>
      {[min, (max + min) / 2, max].map((v, i) => (
        <g key={i}>
          <line x1={left} x2={right} y1={y(v)} y2={y(v)} stroke="#2a4652" />
          <text x={left - 4} y={y(v) + 4} textAnchor="end">
            {Math.round(v).toLocaleString("en-US")}
            {sentiment && "%"}
          </text>
        </g>
      ))}
      {years.map(
        (n, i) =>
          (i === 0 ||
            i === years.length - 1 ||
            (i % Math.max(2, Math.ceil(years.length / 4)) === 0 && i < years.length - 2)) && (
            <text key={n} x={x(n)} y={h - 6} textAnchor={i === years.length - 1 ? "end" : "middle"}>
              {n}
            </text>
          ),
      )}
      <line x1={x(year)} x2={x(year)} y1={top} y2={bottom} stroke="#b5dcd9" strokeDasharray="2 4" />
      {lines.map((line, i) => (
        <g key={i}>
          <polyline
            points={line.points.map((p) => x(p.year) + "," + y(p.value)).join(" ")}
            stroke={line.color}
            strokeWidth="2"
            strokeDasharray={line.forecast ? "5 4" : undefined}
            fill="none"
          />
          {line.points.map((p) => (
            <circle
              key={p.year}
              cx={x(p.year)}
              cy={y(p.value)}
              r={p.year === year ? 3.3 : 2.4}
              fill={line.color}
            />
          ))}
        </g>
      ))}
      {years.map((n, i) => {
        const edge = i ? (x(years[i - 1]) + x(n)) / 2 : left;
        const end = i === years.length - 1 ? right + 8 : (x(n) + x(years[i + 1])) / 2;
        return (
          <rect
            key={n}
            x={edge}
            width={end - edge}
            y={0}
            height={h}
            fill="transparent"
            className="year-hit"
            onClick={() => onYear(n)}
          >
            <title>{n}</title>
          </rect>
        );
      })}
    </svg>
  );
}

export function HealthRadar({ dashboard: d, locale }: { dashboard: IndustryChainDashboard; locale: Locale }) {
  const weights = d.driverWeights ?? [];
  const growth = d.scaleAmount > 0 ? (d.forecastScaleAmount / d.scaleAmount - 1) * 100 : d.cagr;
  const weightScore = (i: number, baseline = 0.2) =>
    d.healthIndex + ((weights[i]?.weight ?? baseline) - baseline) * 45;
  const potential =
    d.healthIndex + Math.max(0, Math.min(12, growth)) * 0.18 + d.cagr * 0.35 - d.evaluation?.mape * 0.015;
  const values = [weightScore(1), weightScore(4, 0.14), weightScore(3), potential, weightScore(0, 0.18)];
  if (!weights.length || !values.every(Number.isFinite)) return null;
  const names =
    locale === "zh"
      ? ["创新能力", "产业协同", "市场活跃", "发展潜力", "政策环境"]
      : ["Innovation", "Synergy", "Market", "Potential", "Policy"];
  const scores = values.map((v) => Math.round(Math.max(0, Math.min(100, v)) * 10) / 10);
  const pos = (n: number, r: number) => [
    (125 + Math.sin((n * 2 * Math.PI) / 5) * 47 * r).toFixed(2),
    (88 - Math.cos((n * 2 * Math.PI) / 5) * 47 * r).toFixed(2),
  ];
  const polygon = (r: number[]) => r.map((v, i) => pos(i, v).join(",")).join(" ");
  const labels = [
    [125, 13],
    [176, 68],
    [157, 144],
    [90, 144],
    [73, 68],
  ];
  return (
    <svg
      className="radar"
      viewBox="22 0 226 164"
      role="img"
      aria-label={locale === "zh" ? "产业链健康度五维雷达" : "Industry health dimensions"}
    >
      <defs>
        <linearGradient id="gx-health" x2=".3" y2="1">
          <stop stopColor="#6df4dd" stopOpacity=".7" />
          <stop offset="1" stopColor="#398ba6" stopOpacity=".35" />
        </linearGradient>
      </defs>
      {[0.34, 0.67, 1].map((r) => (
        <polygon key={r} points={polygon(scores.map(() => r))} fill="none" stroke="#36616e" />
      ))}
      {scores.map((_, i) => (
        <line key={i} x1={125} y1={88} x2={pos(i, 1)[0]} y2={pos(i, 1)[1]} stroke="#294e5a" />
      ))}
      <polygon
        points={polygon(scores.map((s) => s / 100))}
        fill="url(#gx-health)"
        stroke="#85f5e3"
        strokeWidth="1.8"
      />
      {scores.map((s, i) => (
        <Fragment key={i}>
          <circle cx={pos(i, s / 100)[0]} cy={pos(i, s / 100)[1]} r="2.6" fill="#b9fff2" />
          <text x={labels[i][0]} y={labels[i][1]} textAnchor={i === 4 ? "end" : i === 1 ? "start" : "middle"}>
            {names[i]}
            <tspan x={labels[i][0]} dy="15">
              {s}
            </tspan>
          </text>
        </Fragment>
      ))}
    </svg>
  );
}

const cityNames: Record<string, string> = {
  南宁: "Nanning",
  桂林: "Guilin",
  梧州: "Wuzhou",
  玉林: "Yulin",
  河池: "Hechi",
  柳州: "Liuzhou",
  贵港: "Guigang",
  百色: "Baise",
  北海: "Beihai",
  钦州: "Qinzhou",
  防城港: "Fangchenggang",
  崇左: "Chongzuo",
  贺州: "Hezhou",
  来宾: "Laibin",
};

export function RegionHits({
  rows,
  locale,
}: {
  rows: IndustryChainDashboard["regionDistribution"];
  locale: Locale;
}) {
  const [hover, setHover] = useState("");
  const top = rows.slice(0, 5);
  const hits = new Map(top.map((r) => [r.region.replace(/市$/, ""), r.value]));
  const max = Math.max(...top.map((row) => row.value), 1);
  const name = (city: string) => (locale === "zh" ? city : (cityNames[city] ?? city));
  return (
    <>
      <div className="regions-view">
        <svg
          viewBox="0 0 192 151"
          role="img"
          aria-label={locale === "zh" ? "广西地市新闻命中分布" : "News coverage across Guangxi cities"}
        >
          {/* Prefecture boundaries projected from DataV.GeoAtlas 450000_full. */}
          {boundaries.map(({ city, path }) => {
            const value = hits.get(city);
            return (
              <path
                key={city}
                d={path}
                fill={
                  value == null
                    ? "#285267"
                    : "hsl(" + (194 - (22 * value) / max) + " 46% " + (43 + (23 * value) / max) + "%)"
                }
                stroke={hover === city ? "white" : "#92b7c5"}
                strokeWidth={hover === city ? 1.7 : 0.5}
                onMouseEnter={() => setHover(city)}
                onMouseLeave={() => setHover("")}
              >
                <title>{name(city) + " · " + (value ?? (locale === "zh" ? "未列入前五" : "Outside top five"))}</title>
              </path>
            );
          })}
        </svg>
        <div className="city-list">
          {top.map((row) => {
            const city = row.region.replace(/市$/, "");
            return (
              <div
                className="city-row"
                key={city}
                data-active={hover === city}
                onMouseEnter={() => setHover(city)}
                onMouseLeave={() => setHover("")}
              >
                <span>{name(city)}</span>
                <span className="track">
                  <i style={{ width: (100 * row.value) / max + "%" }} />
                </span>
                <b>
                  {row.value}
                  {locale === "zh" ? " 篇" : ""}
                </b>
              </div>
            );
          })}
        </div>
      </div>
      <div className="map-key">
        <i />
        {locale === "zh" ? "前五城市" : "Top five"}
        <i />
        {locale === "zh" ? "其余地市" : "Other cities"}
      </div>
    </>
  );
}
