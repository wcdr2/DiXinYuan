"use client";

import Link from "next/link";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { withLocale } from "@/lib/site";
import type { CSSProperties, ReactNode } from "react";
import type {
  IndustryChainDataset,
  IndustryChainForecast,
  IndustryChainPhase,
  IndustryChainRegionDistribution,
  IndustryChainStage,
  IndustryChainTrendPoint,
  Locale,
} from "@/lib/types";

interface IndustryChainAtlasProps {
  locale: Locale;
  dataset: IndustryChainDataset;
}

interface ForecastResponse {
  forecast: IndustryChainForecast;
  error?: string;
}

interface GuangxiShape {
  id: string;
  labelZh: string;
  labelEn: string;
  path: string;
  labelX: number;
  labelY: number;
}

const guangxiShapes: GuangxiShape[] = [
  { id: "baise", labelZh: "百色", labelEn: "Baise", path: "M56 250 L148 180 L232 198 L218 286 L114 350 L52 308 Z", labelX: 138, labelY: 258 },
  { id: "hechi", labelZh: "河池", labelEn: "Hechi", path: "M158 116 L290 78 L338 154 L244 208 L160 176 L132 138 Z", labelX: 226, labelY: 144 },
  { id: "liuzhou", labelZh: "柳州", labelEn: "Liuzhou", path: "M300 96 L414 92 L452 176 L364 234 L274 198 L252 142 Z", labelX: 350, labelY: 148 },
  { id: "guilin", labelZh: "桂林", labelEn: "Guilin", path: "M430 88 L542 100 L576 180 L488 222 L402 184 L388 126 Z", labelX: 482, labelY: 146 },
  { id: "hezhou", labelZh: "贺州", labelEn: "Hezhou", path: "M552 114 L666 128 L684 226 L594 246 L560 184 Z", labelX: 618, labelY: 168 },
  { id: "laibin", labelZh: "来宾", labelEn: "Laibin", path: "M236 218 L350 228 L390 320 L304 362 L218 306 L206 246 Z", labelX: 300, labelY: 276 },
  { id: "guigang", labelZh: "贵港", labelEn: "Guigang", path: "M390 226 L504 236 L520 324 L412 362 L366 302 Z", labelX: 446, labelY: 286 },
  { id: "wuzhou", labelZh: "梧州", labelEn: "Wuzhou", path: "M518 252 L650 260 L690 360 L582 418 L522 322 Z", labelX: 610, labelY: 320 },
  { id: "nanning", labelZh: "南宁", labelEn: "Nanning", path: "M216 314 L332 290 L388 366 L308 438 L204 386 Z", labelX: 294, labelY: 362 },
  { id: "chongzuo", labelZh: "崇左", labelEn: "Chongzuo", path: "M118 352 L214 316 L202 386 L264 452 L160 500 L84 434 Z", labelX: 166, labelY: 414 },
  { id: "qinzhou", labelZh: "钦州", labelEn: "Qinzhou", path: "M314 438 L392 394 L454 446 L408 516 L328 520 L284 474 Z", labelX: 368, labelY: 456 },
  { id: "beihai", labelZh: "北海", labelEn: "Beihai", path: "M336 520 L410 516 L456 548 L398 586 L314 576 L288 548 Z", labelX: 372, labelY: 552 },
  { id: "fangchenggang", labelZh: "防城港", labelEn: "Fangchenggang", path: "M158 500 L264 452 L286 474 L286 548 L202 582 L132 548 Z", labelX: 210, labelY: 536 },
  { id: "yulin", labelZh: "玉林", labelEn: "Yulin", path: "M412 364 L528 334 L588 424 L504 506 L408 516 L456 446 Z", labelX: 494, labelY: 432 },
];

const guangxiOutlinePath = "M226 168L310 135L410 160L494 122L612 164L660 232L723 256L760 336L734 428L688 502L628 546L540 564L436 600L338 580L268 528L214 444L174 358L184 266L226 168Z";

const guangxiNetworkPaths = [
  "M268 528L338 580L436 600L540 564L628 546L688 502",
  "M214 444L338 390L468 430L598 382L688 502",
  "M184 266L312 286L430 242L564 278L660 232",
  "M312 286L338 390L468 430L430 242",
  "M564 278L598 382L540 564",
];

const phaseGroups: Array<{
  phase: IndustryChainPhase;
  titleZh: string;
  titleEn: string;
  subtitleZh: string;
  subtitleEn: string;
  stageIds: string[];
}> = [
  {
    phase: "upstream",
    titleZh: "上游：基础支撑",
    titleEn: "Upstream: foundations",
    subtitleZh: "核心硬件 · 基础软件 · 基础数据",
    subtitleEn: "Hardware · Software · Data",
    stageIds: ["core-hardware", "base-software", "base-data"],
  },
  {
    phase: "midstream",
    titleZh: "中游：数据服务",
    titleEn: "Midstream: data services",
    subtitleZh: "空间加工 · 时空平台 · 解决方案",
    subtitleEn: "Processing · Platforms · Solutions",
    stageIds: ["spatial-processing", "spatiotemporal-platform", "industry-solutions"],
  },
  {
    phase: "downstream",
    titleZh: "下游：行业服务与跨境合作",
    titleEn: "Downstream: services and ASEAN",
    subtitleZh: "政务应用 · 产业应用 · 低空经济 · 东盟应用",
    subtitleEn: "Government · Industry · Low-altitude · ASEAN",
    stageIds: ["government-applications", "industrial-applications", "low-altitude-economy", "asean-cross-border"],
  },
];

const iconMap: Record<string, string> = {
  "core-hardware": "◎",
  "base-software": "▣",
  "base-data": "▤",
  "spatial-processing": "◇",
  "spatiotemporal-platform": "⬡",
  "industry-solutions": "◈",
  "government-applications": "▥",
  "industrial-applications": "✦",
  "low-altitude-economy": "⌁",
  "asean-cross-border": "◎",
  "policy-path": "↺",
  "factor-response": "⇄",
  "benefit-evaluation": "Σ",
};

const regionNameToId: Record<string, string> = {
  南宁市: "nanning",
  南宁: "nanning",
  桂林市: "guilin",
  桂林: "guilin",
  柳州市: "liuzhou",
  柳州: "liuzhou",
  玉林市: "yulin",
  玉林: "yulin",
  北海市: "beihai",
  北海: "beihai",
  河池市: "hechi",
  河池: "hechi",
  百色市: "baise",
  百色: "baise",
  梧州市: "wuzhou",
  梧州: "wuzhou",
  钦州市: "qinzhou",
  钦州: "qinzhou",
  贵港市: "guigang",
  贵港: "guigang",
  来宾市: "laibin",
  来宾: "laibin",
  崇左市: "chongzuo",
  崇左: "chongzuo",
  贺州市: "hezhou",
  贺州: "hezhou",
  防城港市: "fangchenggang",
  防城港: "fangchenggang",
};

function label(locale: Locale, zh: string, en: string) {
  return locale === "zh" ? zh : en;
}

function stageLabel(locale: Locale, stage: IndustryChainStage) {
  return locale === "zh" ? stage.labelZh : stage.labelEn;
}

function compactNumber(value: number, digits = 1) {
  if (!Number.isFinite(value)) return "0";
  return Number.isInteger(value) ? String(value) : value.toFixed(digits);
}

function trendLabel(locale: Locale, trend: IndustryChainStage["trend"]) {
  const zh = {
    rising: "上升",
    stable: "稳定",
    adjusting: "调整",
    risk_watch: "风险",
  } satisfies Record<IndustryChainStage["trend"], string>;
  const en = {
    rising: "Rising",
    stable: "Stable",
    adjusting: "Adjusting",
    risk_watch: "Risk",
  } satisfies Record<IndustryChainStage["trend"], string>;
  return locale === "zh" ? zh[trend] : en[trend];
}

function trendMark(trend: IndustryChainStage["trend"]) {
  if (trend === "rising") return "↑";
  if (trend === "adjusting") return "↘";
  if (trend === "risk_watch") return "!";
  return "→";
}

function chartPoints(values: number[], width: number, height: number, pad = 0) {
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = Math.max(max - min, 1);
  return values
    .map((value, index) => {
      const x = values.length === 1 ? width / 2 : (index / (values.length - 1)) * width;
      const y = height - ((value - min) / span) * height;
      return `${(x + pad).toFixed(1)},${(y + pad).toFixed(1)}`;
    })
    .join(" ");
}

function pointList(values: number[], width: number, height: number, pad = 0) {
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = Math.max(max - min, 1);
  return values.map((value, index) => {
    const x = values.length === 1 ? width / 2 : (index / (values.length - 1)) * width;
    const y = height - ((value - min) / span) * height;
    return {
      x: x + pad,
      y: y + pad,
      value,
    };
  });
}

function scalePointY(value: number, height: number, min: number, max: number) {
  const span = Math.max(max - min, 1);
  return height - ((value - min) / span) * height;
}

function trendLinePoints(
  points: Array<{ year: number; value: number }>,
  years: number[],
  width: number,
  height: number,
  min: number,
  max: number,
) {
  return points
    .map((point) => {
      const yearIndex = Math.max(0, years.indexOf(point.year));
      const x = years.length <= 1 ? width / 2 : (yearIndex / (years.length - 1)) * width;
      const y = scalePointY(point.value, height, min, max);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

function trendDotPoints(
  points: Array<{ year: number; value: number }>,
  years: number[],
  width: number,
  height: number,
  min: number,
  max: number,
) {
  return points.map((point) => {
    const yearIndex = Math.max(0, years.indexOf(point.year));
    return {
      x: years.length <= 1 ? width / 2 : (yearIndex / (years.length - 1)) * width,
      y: scalePointY(point.value, height, min, max),
      value: point.value,
    };
  });
}

function polarPoint(cx: number, cy: number, radius: number, angle: number) {
  const rad = ((angle - 90) * Math.PI) / 180;
  return [cx + radius * Math.cos(rad), cy + radius * Math.sin(rad)] as const;
}

function donutSegment(cx: number, cy: number, r: number, width: number, start: number, end: number) {
  const safeEnd = Math.max(end, start + 0.01);
  const [x1, y1] = polarPoint(cx, cy, r, start);
  const [x2, y2] = polarPoint(cx, cy, r, safeEnd);
  const [x3, y3] = polarPoint(cx, cy, r - width, safeEnd);
  const [x4, y4] = polarPoint(cx, cy, r - width, start);
  const large = safeEnd - start > 180 ? 1 : 0;
  return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} L ${x3} ${y3} A ${r - width} ${r - width} 0 ${large} 0 ${x4} ${y4} Z`;
}

function useAiForecast(locale: Locale, dataset: IndustryChainDataset) {
  const [forecast, setForecast] = useState(dataset.forecast);
  const [status, setStatus] = useState<"loading" | "ready" | "fallback">("loading");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/industry-chain/forecast", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale, dataset }),
    })
      .then(async (response) => {
        const body = (await response.json().catch(() => null)) as ForecastResponse | null;
        if (cancelled) return;
        if (response.ok && body?.forecast) {
          setForecast(body.forecast);
          setStatus(body.forecast.model === "deterministic-fallback" ? "fallback" : "ready");
          return;
        }
        setStatus("fallback");
      })
      .catch(() => {
        if (!cancelled) setStatus("fallback");
      });
    return () => {
      cancelled = true;
    };
  }, [dataset, locale]);

  return { forecast, status };
}

function deriveDashboard(dataset: IndustryChainDataset): IndustryChainDataset["dashboard"] {
  const phases = dataset.phases;
  const phaseTotal = phases.reduce((total, phase) => total + phase.heatScore + phase.evidenceCount, 0) || 1;
  const trendSeries: IndustryChainTrendPoint[] = [{
    year: new Date(dataset.updatedAt).getFullYear(),
    actual: Math.round((dataset.stages.reduce((total, stage) => total + stage.heatScore, 0) + dataset.evidenceArticles.length * 4) * 10) / 10,
    sentimentPositive: 0,
    sentimentNeutral: 100,
    sentimentNegative: 0,
  }];

  return {
    baseYear: trendSeries[0].year,
    forecastEndYear: 2030,
    scaleAmount: trendSeries[0].actual ?? 0,
    forecastScaleAmount: trendSeries[0].actual ?? 0,
    enterpriseCount: dataset.evidenceArticles.length,
    employeeCount: dataset.evidenceArticles.length,
    coveredCities: 0,
    coveredDistricts: dataset.stages.length,
    cagr: 0,
    healthIndex: dataset.summary.averageConfidence,
    evaluation: { mape: 0, rmse: 0, r2: 0, accuracy: 0 },
    trendSeries,
    driverWeights: phases.map((phase) => ({
      labelZh: phase.labelZh,
      labelEn: phase.labelEn,
      weight: Math.round(((phase.heatScore + phase.evidenceCount) / phaseTotal) * 100) / 100,
    })),
    impactEvents: dataset.evidenceArticles.slice(0, 5).map((article) => ({ title: article.title, impactScore: 0 })),
    regionDistribution: [],
    phaseShares: phases.map((phase) => ({
      phase: phase.phase,
      labelZh: phase.labelZh,
      labelEn: phase.labelEn,
      percent: Math.round(((phase.heatScore + phase.evidenceCount) / phaseTotal) * 1000) / 10,
    })),
  };
}

function regionIdFor(item: IndustryChainRegionDistribution) {
  return item.regionId ?? regionNameToId[item.region] ?? regionNameToId[item.region.replace(/市$/, "")] ?? "";
}

export function IndustryChainAtlas({ locale, dataset }: IndustryChainAtlasProps) {
  const { status } = useAiForecast(locale, dataset);
  const dashboard = useMemo(() => dataset.dashboard ?? deriveDashboard(dataset), [dataset]);
  const [activeTab, setActiveTab] = useState("overview");
  const [navNotice, setNavNotice] = useState("");
  const [selectedStageId, setSelectedStageId] = useState(dataset.summary.strongestStageId || dataset.stages[0]?.id || "");
  const [focusedPanelId, setFocusedPanelId] = useState<string | null>(null);
  const [hoveredRegionId, setHoveredRegionId] = useState<string | null>(null);
  const [hasManualStageSelection, setHasManualStageSelection] = useState(false);
  const [introReady, setIntroReady] = useState(false);
  const stageMap = useMemo(() => new Map(dataset.stages.map((stage) => [stage.id, stage])), [dataset.stages]);
  const selectedStage = stageMap.get(selectedStageId) ?? dataset.stages[0];
  const topRegionIds = useMemo(() => new Set(dashboard.regionDistribution.map(regionIdFor).filter(Boolean)), [dashboard.regionDistribution]);
  const activeStageId = selectedStageId;
  const dimmedStageId = hasManualStageSelection ? selectedStageId : null;
  const maxRegionValue = useMemo(() => Math.max(...dashboard.regionDistribution.map((item) => item.value), 1), [dashboard.regionDistribution]);
  const {
    allYears,
    chartMax,
    chartMin,
    actualPoints,
    forecastPoints,
    chartDots,
    forecastDots,
  } = useMemo(() => {
    const actualSeries = dashboard.trendSeries.filter((point) => typeof point.actual === "number");
    const predictedSeries = dashboard.trendSeries.filter((point) => typeof point.predicted === "number");
    const years = dashboard.trendSeries.map((point) => point.year);
    const actualTrendPoints = actualSeries.map((point) => ({
      year: point.year,
      value: point.actual ?? 0,
    }));
    const forecastTrendPoints = [
      ...(actualSeries.length ? [{ year: actualSeries.at(-1)?.year ?? dashboard.baseYear, value: actualSeries.at(-1)?.actual ?? 0 }] : []),
      ...predictedSeries.map((point) => ({
        year: point.year,
        value: point.predicted ?? 0,
      })),
    ];
    const chartValues = [
      ...actualSeries.map((point) => point.actual ?? 0),
      ...predictedSeries.map((point) => point.predicted ?? 0),
    ];
    const chartMinRaw = chartValues.length ? Math.min(...chartValues) : 0;
    const chartMaxRaw = chartValues.length ? Math.max(...chartValues) : 1;
    const chartPadding = Math.max((chartMaxRaw - chartMinRaw) * 0.14, 8);
    const min = Math.max(0, chartMinRaw - chartPadding);
    const max = chartMaxRaw + chartPadding;

    return {
      allYears: years,
      chartMin: min,
      chartMax: max,
      actualPoints: trendLinePoints(actualTrendPoints, years, 286, 126, min, max),
      forecastPoints: trendLinePoints(forecastTrendPoints, years, 286, 126, min, max),
      chartDots: trendDotPoints(actualTrendPoints, years, 286, 126, min, max),
      forecastDots: trendDotPoints(forecastTrendPoints, years, 286, 126, min, max),
    };
  }, [dashboard.baseYear, dashboard.trendSeries]);
  const {
    sentimentYears,
    sentimentPositive,
    sentimentNeutral,
    sentimentNegative,
    sentimentDots,
  } = useMemo(() => {
    const years = dashboard.trendSeries.map((point) => point.year);
    const sentimentPositiveSeries = dashboard.trendSeries.map((point) => ({ year: point.year, value: point.sentimentPositive }));
    const sentimentNeutralSeries = dashboard.trendSeries.map((point) => ({ year: point.year, value: point.sentimentNeutral }));
    const sentimentNegativeSeries = dashboard.trendSeries.map((point) => ({ year: point.year, value: point.sentimentNegative }));

    return {
      sentimentYears: years,
      sentimentPositive: trendLinePoints(sentimentPositiveSeries, years, 228, 84, 0, 100),
      sentimentNeutral: trendLinePoints(sentimentNeutralSeries, years, 228, 84, 0, 100),
      sentimentNegative: trendLinePoints(sentimentNegativeSeries, years, 228, 84, 0, 100),
      sentimentDots: {
        positive: trendDotPoints(sentimentPositiveSeries, years, 228, 84, 0, 100),
        neutral: trendDotPoints(sentimentNeutralSeries, years, 228, 84, 0, 100),
        negative: trendDotPoints(sentimentNegativeSeries, years, 228, 84, 0, 100),
      },
    };
  }, [dashboard.trendSeries]);
  const healthArc = Math.min(330, Math.max(0, dashboard.healthIndex / 100 * 330));
  const healthRadar = useMemo(() => {
    const clampHealthScore = (value: number) => Math.min(100, Math.max(0, Math.round(value * 10) / 10));
  const driverWeight = (index: number, fallback = 0.2) => dashboard.driverWeights[index]?.weight ?? fallback;
  const healthScoreFromWeight = (index: number, neutral = 0.2) =>
    clampHealthScore(dashboard.healthIndex + (driverWeight(index, neutral) - neutral) * 45);
  const forecastGrowth = dashboard.scaleAmount > 0
    ? ((dashboard.forecastScaleAmount - dashboard.scaleAmount) / dashboard.scaleAmount) * 100
    : dashboard.cagr;
  const healthRadarMetrics = [
    { labelZh: "创新能力", labelEn: "Innovation", score: healthScoreFromWeight(1) },
    { labelZh: "产业协同", labelEn: "Coordination", score: healthScoreFromWeight(4, 0.14) },
    { labelZh: "市场活跃", labelEn: "Market", score: healthScoreFromWeight(3) },
    {
      labelZh: "发展潜力",
      labelEn: "Potential",
      score: clampHealthScore(
        dashboard.healthIndex
        + Math.min(Math.max(forecastGrowth, 0), 12) * 0.18
        + dashboard.cagr * 0.35
        - dashboard.evaluation.mape * 0.015,
      ),
    },
    { labelZh: "政策环境", labelEn: "Policy", score: healthScoreFromWeight(0, 0.18) },
  ];
  const radarCenter = { x: 125, y: 112 };
  const radarRadius = 70;
  const healthRadarGrid = [0.38, 0.62, 0.82, 1].map((ratio) =>
    healthRadarMetrics.map((_, index) => {
      const [x, y] = polarPoint(radarCenter.x, radarCenter.y, radarRadius * ratio, index * 72);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(" "),
  );
  const healthRadarSpokes = healthRadarMetrics.map((_, index) => {
    const [x, y] = polarPoint(radarCenter.x, radarCenter.y, radarRadius, index * 72);
    return { x, y };
  });
  const healthRadarPolygon = healthRadarMetrics.map((item, index) => {
    const [x, y] = polarPoint(radarCenter.x, radarCenter.y, radarRadius * (item.score / 100), index * 72);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
  const healthRadarDots = healthRadarMetrics.map((item, index) => {
    const [x, y] = polarPoint(radarCenter.x, radarCenter.y, radarRadius * (item.score / 100), index * 72);
    return { ...item, x, y };
  });
  const healthRadarLabels = healthRadarMetrics.map((item, index) => {
    const [x, y] = polarPoint(radarCenter.x, radarCenter.y, 95, index * 72);
    const anchor = index === 1 ? "start" : index === 4 ? "end" : "middle";
    return { ...item, index, x, y, anchor };
  });
    return {
      radarCenter,
      healthRadarGrid,
      healthRadarSpokes,
      healthRadarPolygon,
      healthRadarDots,
      healthRadarLabels,
    };
  }, [
    dashboard.cagr,
    dashboard.driverWeights,
    dashboard.evaluation.mape,
    dashboard.forecastScaleAmount,
    dashboard.healthIndex,
    dashboard.scaleAmount,
  ]);
  const {
    radarCenter,
    healthRadarGrid,
    healthRadarSpokes,
    healthRadarPolygon,
    healthRadarDots,
    healthRadarLabels,
  } = healthRadar;
  const tabs = [
    ["home", label(locale, "首页", "Home")],
    ["overview", label(locale, "产业链总览", "Overview")],
    ["upstream", label(locale, "上游：基础支撑", "Upstream")],
    ["midstream", label(locale, "中游：数据服务", "Midstream")],
    ["downstream", label(locale, "下游：行业服务", "Downstream")],
    ["cross", label(locale, "跨境合作", "Cross-border")],
    ["forecast", label(locale, "分析预测", "Forecast")],
  ];
  const tabCount = tabs.length;
  const tabIndex = Math.max(0, tabs.findIndex(([key]) => key === activeTab));
  const handleNavClick = useCallback((key: string) => {
    if (key === "overview") {
      setActiveTab(key);
      setNavNotice("");
      return;
    }
    setNavNotice(label(locale, "正在开发", "In development"));
    window.setTimeout(() => setNavNotice(""), 1600);
  }, [locale]);
  const showRegionHover = useCallback((regionId: string) => {
    if (!regionId) return;
    setHoveredRegionId((current) => (current === regionId ? current : regionId));
  }, []);
  const clearRegionHover = useCallback(() => {
    setHoveredRegionId((current) => (current === null ? current : null));
  }, []);
  const focusButton = useCallback((panelId: string) => (
    <button
      type="button"
      className="chain-panel__focus"
      aria-label={label(locale, "聚焦当前面板", "Focus this panel")}
      aria-pressed={focusedPanelId === panelId}
      onClick={() => setFocusedPanelId((current) => (current === panelId ? null : panelId))}
    >
      <span aria-hidden="true" />
    </button>
  ), [focusedPanelId, locale]);
  const panelClass = (panelId: string, extra = "") =>
    `chain-panel chain-panel--focusable ${extra} ${focusedPanelId === panelId ? "is-focused" : ""}`.trim();

  useEffect(() => {
    setIntroReady(true);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setFocusedPanelId(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <section
      className={`chain-panorama ${introReady ? "is-ready" : ""} ${focusedPanelId ? "has-focused-panel" : ""}`}
      aria-label={label(locale, "广西地球空间信息产业链全景图谱", "Guangxi geospatial industry-chain panorama")}
    >
      <div className="chain-panorama__motion-layer" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <header className="chain-panorama__top">
        <h1>{label(locale, "广西地球空间信息产业链全景图谱", "Guangxi Geospatial Industry Chain Panorama")}</h1>
        <nav
          aria-label={label(locale, "产业链板块", "Industry chain sections")}
          style={{ "--active-tab-left": `${tabIndex * (100 / tabCount)}%`, "--tab-count": tabCount } as CSSProperties}
        >
          <Link href={withLocale(locale, "/")} className="chain-top-home">
            {tabs[0][1]}
          </Link>
          {tabs.slice(1).map(([key, text]) => (
            <button key={key} type="button" className={activeTab === key ? "is-active" : ""} onClick={() => handleNavClick(key)}>
              {text}
            </button>
          ))}
          {navNotice ? <span className="chain-nav-notice" role="status">{navNotice}</span> : null}
        </nav>
        <div className="chain-panorama__years">
          <span>{dashboard.trendSeries[0]?.year ?? dashboard.baseYear}-{dashboard.forecastEndYear}</span>
          <span aria-hidden="true">□</span>
        </div>
      </header>

      <div className="chain-panorama__grid">
        <aside className="chain-panorama__left">
          <section className={panelClass("overview")}>
            {focusButton("overview")}
            <h2>{label(locale, `产业链新闻挖掘概览（${dashboard.baseYear}）`, `News-mined overview (${dashboard.baseYear})`)}</h2>
            <div className="chain-kpis">
              <div>
                <i>▦</i>
                <span>{label(locale, "热度总指数", "Heat index")}</span>
                <strong><b>{compactNumber(dashboard.scaleAmount)}</b><em>{label(locale, "指数", "index")}</em></strong>
                <small>{label(locale, "算法生成", "Algorithmic")}</small>
              </div>
              <div>
                <i>▥</i>
                <span>{label(locale, "产业链样本", "Chain samples")}</span>
                <strong><b>{dashboard.enterpriseCount}</b><em>{label(locale, "篇", "articles")}</em></strong>
                <small>{label(locale, "新闻命中", "News hits")}</small>
              </div>
              <div>
                <i>◉</i>
                <span>{label(locale, "证据新闻", "Evidence")}</span>
                <strong><b>{dashboard.employeeCount}</b><em>{label(locale, "篇", "articles")}</em></strong>
                <small>{label(locale, "节点证据", "Node evidence")}</small>
              </div>
              <div>
                <i>⌖</i>
                <span>{label(locale, "覆盖城市", "Cities")}</span>
                <strong><b>{dashboard.coveredCities}</b><em>{label(locale, "个", "")}</em></strong>
                <small>{label(locale, `${dashboard.coveredDistricts} 个链段`, `${dashboard.coveredDistricts} stages`)}</small>
              </div>
            </div>
          </section>

          <section className={panelClass("forecast", "chain-panel--forecast")}>
            {focusButton("forecast")}
            <h2>{label(locale, `产业链发展趋势预测（${dashboard.baseYear}-${dashboard.forecastEndYear}）`, `Trend forecast (${dashboard.baseYear}-${dashboard.forecastEndYear})`)}</h2>
            <div className="chain-forecast-kpis">
              <div>
                <span>{label(locale, "预测2030热度指数", "2030 heat forecast")}</span>
                <strong><b>{compactNumber(dashboard.forecastScaleAmount)}</b><em>{label(locale, "指数", "index")}</em></strong>
              </div>
              <div>
                <span>{label(locale, "年均趋势增速", "Annual trend")}</span>
                <strong><b>{compactNumber(dashboard.cagr)}</b><em>%</em></strong>
              </div>
            </div>
            <p>{label(locale, "算法：课题三产业链词典匹配 + 新闻证据加权 + 时间窗增速 + 线性趋势外推。", "Method: thesis-defined chain lexicon + news evidence weighting + time-window growth + linear extrapolation.")}</p>
            <ul className="chain-algorithms" aria-label={label(locale, "预测算法组合", "Forecast algorithms")}>
              <li><span>✓</span>{label(locale, "标题、摘要、关键词、地域标签命中产业链词典", "Lexicon hits from title, summary, keywords and region tags")}</li>
              <li><span>✓</span>{label(locale, "按新闻证据强度计算热度、增速、置信度", "Heat, growth and confidence from news evidence")}</li>
              <li><span>✓</span>{label(locale, "用历史新闻热度序列外推未来趋势", "Forecast from historical news-heat series")}</li>
            </ul>
            <svg viewBox="0 0 330 188" className="chain-line-chart" role="img" aria-label={label(locale, "产业链热度预测折线图", "Industry chain heat forecast line chart")}>
              <defs>
                <linearGradient id="chainActualLine" x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0%" stopColor="#48c9ff" />
                  <stop offset="100%" stopColor="#6ea8ff" />
                </linearGradient>
                <linearGradient id="chainForecastLine" x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0%" stopColor="#74f08c" />
                  <stop offset="100%" stopColor="#d8ef69" />
                </linearGradient>
              </defs>
              <g transform="translate(28 22)">
                {[0, 1, 2, 3, 4].map((line) => (
                  <line key={line} x1="0" x2="286" y1={line * 31.5} y2={line * 31.5} />
                ))}
                <line className="axis" x1="0" x2="286" y1="126" y2="126" />
                <line className="axis" x1="0" x2="0" y1="0" y2="126" />
                <text x="-6" y="4" textAnchor="end">{compactNumber(chartMax, 0)}</text>
                <text x="-6" y="129" textAnchor="end">{compactNumber(chartMin, 0)}</text>
                {allYears.map((year, index) => (
                  <text key={year} x={allYears.length === 1 ? 0 : (index / Math.max(allYears.length - 1, 1)) * 286} y="148" textAnchor="middle">
                    {year}
                  </text>
                ))}
                {actualPoints ? <polyline points={actualPoints} className="is-actual" /> : null}
                {forecastPoints ? <polyline points={forecastPoints} className="is-forecast" /> : null}
                {chartDots.map((point, index) => (
                  <circle key={`actual-${index}`} className="is-actual-dot" cx={point.x} cy={point.y} r="3.8" />
                ))}
                {forecastDots.map((point, index) => (
                  <circle key={`forecast-${index}`} className="is-forecast-dot" cx={point.x} cy={point.y} r="3.8" />
                ))}
              </g>
            </svg>
            <div className="chain-chart-legend chain-chart-legend--line"><span>{label(locale, "新闻热度", "Actual heat")}</span><span>{label(locale, "趋势预测", "Forecast")}</span></div>
            <div className="chain-model-metrics">
              <div><span>{label(locale, "MAPE回测", "MAPE")}</span><strong>{dashboard.evaluation.mape}%</strong></div>
              <div><span>RMSE</span><strong>{dashboard.evaluation.rmse}</strong></div>
              <div><span>R²</span><strong>{dashboard.evaluation.r2}</strong></div>
              <div><span>{label(locale, "回测准确率", "Backtest")}</span><strong>{dashboard.evaluation.accuracy}%</strong></div>
            </div>
          </section>
        </aside>

        <main className="chain-panorama__center">
          <h2>⌁ {label(locale, "产业链全景视图", "Industry-chain panorama")}</h2>
          <div className={`chain-architecture chain-panel--focusable ${activeStageId ? "has-active-stage" : ""} ${focusedPanelId === "architecture" ? "is-focused" : ""}`}>
            {focusButton("architecture")}
            {phaseGroups.map((group, index) => {
              const stages = group.stageIds.map((id) => stageMap.get(id)).filter((stage): stage is IndustryChainStage => Boolean(stage));
              return (
                <Fragment key={group.phase}>
                  <div className={`chain-column chain-column--${group.phase}`} id={group.phase}>
                    <header>
                      <strong>{label(locale, group.titleZh, group.titleEn)}</strong>
                      <span>{label(locale, group.subtitleZh, group.subtitleEn)}</span>
                    </header>
                    <div className="chain-column__nodes">
                      {stages.map((stage) => (
                        <button
                          key={stage.id}
                          type="button"
                          className={`chain-node is-${stage.trend} ${selectedStageId === stage.id ? "is-selected" : ""} ${dimmedStageId && dimmedStageId !== stage.id ? "is-dimmed" : ""}`}
                          onClick={() => {
                            setSelectedStageId(stage.id);
                            setHasManualStageSelection(true);
                          }}
                          title={label(locale, `${stageLabel(locale, stage)}：点击查看指标与证据新闻`, `${stageLabel(locale, stage)}: click for metrics and evidence`)}
                        >
                          <i>{iconMap[stage.id] ?? "◌"}</i>
                          <b className="chain-node__trend">{trendMark(stage.trend)}</b>
                          <div>
                            <strong>{stageLabel(locale, stage)}</strong>
                            <span>{stage.keywords.slice(0, 3).join(" · ")}</span>
                            <small>{label(locale, `热度 ${stage.heatScore} · 证据 ${stage.evidenceCount} · 增速 ${compactNumber(stage.growthRate)}%`, `Heat ${stage.heatScore} · Evidence ${stage.evidenceCount} · Growth ${compactNumber(stage.growthRate)}%`)}</small>
                          </div>
                          <span className="chain-node__tooltip" role="tooltip">
                            <strong>{stageLabel(locale, stage)}</strong>
                            <em>{label(locale, `热度 ${stage.heatScore}`, `Heat ${stage.heatScore}`)}</em>
                            <em>{label(locale, `证据 ${stage.evidenceCount}`, `Evidence ${stage.evidenceCount}`)}</em>
                            <em>{label(locale, `增速 ${compactNumber(stage.growthRate)}%`, `Growth ${compactNumber(stage.growthRate)}%`)}</em>
                            <em>{trendLabel(locale, stage.trend)}</em>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                  {index < phaseGroups.length - 1 ? <div className={`chain-reference-arrow chain-reference-arrow--${index + 1}`} aria-hidden="true"><span /></div> : null}
                </Fragment>
              );
            })}
            <div className="chain-value-output">
              <span>{label(locale, "赋能价值输出", "Value output")}</span>
              <i>◎</i>
              <i>⌬</i>
            </div>
            <div className="chain-feedback-loop" aria-hidden="true">
              <span>{label(locale, "反馈治理", "Feedback governance")}</span>
            </div>
            <div className="chain-base-ring">
              {label(locale, "数据流通 · 技术驱动 · 场景赋能 · 价值创造", "Data flow · Technology · Scenarios · Value creation")}
            </div>
          </div>
          <div className="chain-panorama__bottom">
            <section className={panelClass("drivers")}>
              {focusButton("drivers")}
              <h2>{label(locale, "驱动因素权重（新闻证据贡献）", "Driver weights")}</h2>
              <div className="chain-bars">
                {dashboard.driverWeights.map((item) => (
                  <div key={item.labelZh}>
                    <span>{label(locale, item.labelZh, item.labelEn)}</span>
                    <em style={{ width: `${Math.min(100, item.weight * 100 * 3.3)}%` }} />
                    <strong>{item.weight.toFixed(2)}</strong>
                  </div>
                ))}
              </div>
            </section>
            <section className={panelClass("sentiment")}>
              {focusButton("sentiment")}
              <h2>{label(locale, "新闻情感趋势分析", "News sentiment trend")}</h2>
              <svg viewBox="0 0 300 140" className="chain-sentiment-chart" role="img" aria-label={label(locale, "新闻情感占比趋势坐标图", "News sentiment share trend chart")}>
                <g transform="translate(40 18)">
                  {[0, 25, 50, 75, 100].map((tick) => {
                    const y = scalePointY(tick, 84, 0, 100);
                    return (
                      <g key={tick}>
                        <line x1="0" x2="228" y1={y} y2={y} />
                        <text x="-8" y={y + 3} textAnchor="end">{tick}%</text>
                      </g>
                    );
                  })}
                  <line className="axis" x1="0" x2="228" y1="84" y2="84" />
                  <line className="axis" x1="0" x2="0" y1="0" y2="84" />
                  {sentimentYears.map((year, index) => {
                    const x = sentimentYears.length === 1 ? 0 : (index / Math.max(sentimentYears.length - 1, 1)) * 228;
                    return (
                      <g key={year}>
                        <line className="tick" x1={x} x2={x} y1="84" y2="89" />
                        <text x={x} y="105" textAnchor="middle">{year}</text>
                      </g>
                    );
                  })}
                  <polyline points={sentimentPositive} className="is-positive" />
                  <polyline points={sentimentNeutral} className="is-neutral" />
                  <polyline points={sentimentNegative} className="is-negative" />
                  {sentimentDots.positive.map((point, index) => (
                    <circle key={`positive-${index}`} className="is-positive-dot" cx={point.x} cy={point.y} r="3" />
                  ))}
                  {sentimentDots.neutral.map((point, index) => (
                    <circle key={`neutral-${index}`} className="is-neutral-dot" cx={point.x} cy={point.y} r="3" />
                  ))}
                  {sentimentDots.negative.map((point, index) => (
                    <circle key={`negative-${index}`} className="is-negative-dot" cx={point.x} cy={point.y} r="3" />
                  ))}
                  <text className="axis-label" x="114" y="-7" textAnchor="middle">{label(locale, "情感占比：新闻文本规则识别", "Sentiment share: rule-mined news text")}</text>
                </g>
              </svg>
              <div className="chain-chart-legend"><span>{label(locale, "正面", "Positive")}</span><span>{label(locale, "中性", "Neutral")}</span><span>{label(locale, "负面", "Negative")}</span></div>
            </section>
            <section className={panelClass("detail", "chain-panel--detail")} data-selected-stage={selectedStage?.id ?? ""}>
              {focusButton("detail")}
              <h2>{label(locale, "节点详情与证据入口", "Node detail and evidence")}</h2>
              {selectedStage ? (
                <div key={selectedStage.id} className="chain-stage-detail">
                  <strong>{stageLabel(locale, selectedStage)}</strong>
                  <span>{label(locale, selectedStage.descriptionZh, selectedStage.descriptionEn)}</span>
                  <p>{label(locale, `趋势：${trendLabel(locale, selectedStage.trend)}，置信度 ${selectedStage.confidence}，机会信号：${selectedStage.opportunitySignals.slice(0, 2).join("、") || "暂无"}`, `Trend: ${trendLabel(locale, selectedStage.trend)}, confidence ${selectedStage.confidence}.`)}</p>
                  <Link href={withLocale(locale, `/news?query=${encodeURIComponent(selectedStage.keywords[0] ?? stageLabel(locale, selectedStage))}`)}>
                    {label(locale, "查看证据新闻", "Open evidence news")}
                  </Link>
                </div>
              ) : null}
            </section>
          </div>
        </main>

        <aside className="chain-panorama__right">
          <section className={panelClass("health", "chain-panel--health")}>
            {focusButton("health")}
            <h2>{label(locale, `产业链健康度（${dashboard.baseYear}）`, `Industry-chain health (${dashboard.baseYear})`)}</h2>
            <div className="chain-health">
              <svg viewBox="0 0 260 230" className="chain-health-gauge" aria-label={label(locale, "产业链健康度仪表", "Industry-chain health gauge")}>
                <defs>
                  <linearGradient id="healthGaugeGradient" x1="0%" y1="50%" x2="100%" y2="50%">
                    <stop offset="0%" stopColor="#416cff" />
                    <stop offset="55%" stopColor="#53a7ff" />
                    <stop offset="100%" stopColor="#81ecff" />
                  </linearGradient>
                </defs>
                <circle className="health-gauge-orbit health-gauge-orbit--outer" cx="130" cy="124" r="96" />
                <circle className="health-gauge-orbit health-gauge-orbit--inner" cx="130" cy="124" r="68" />
                <path className="health-gauge-track" d="M55 176 A88 88 0 1 1 205 176" />
                <path className="is-value" d="M55 176 A88 88 0 1 1 205 176" pathLength="330" strokeDasharray={`${healthArc} 330`} />
                <text className="health-gauge-value" x="130" y="126" textAnchor="middle">{compactNumber(dashboard.healthIndex)}</text>
                <text className="health-gauge-label" x="130" y="162" textAnchor="middle">{label(locale, "置信指数", "Confidence")}</text>
              </svg>
              <svg viewBox="0 0 250 220" className="chain-radar" aria-label={label(locale, "产业链健康度五维雷达", "Industry-chain health radar")}>
                {healthRadarGrid.map((points, index) => (
                  <polygon key={points} className={`health-radar-grid health-radar-grid--${index}`} points={points} />
                ))}
                {healthRadarSpokes.map((point, index) => (
                  <line key={index} className="health-radar-spoke" x1={radarCenter.x} y1={radarCenter.y} x2={point.x} y2={point.y} />
                ))}
                <polygon className="health-radar-area" points={healthRadarPolygon} />
                <polyline className="health-radar-edge" points={`${healthRadarPolygon} ${healthRadarPolygon.split(" ")[0]}`} />
                {healthRadarDots.map((point) => (
                  <circle key={`${point.labelEn}-${point.score}`} className="health-radar-dot" cx={point.x} cy={point.y} r="3.5" />
                ))}
                {healthRadarLabels.map((item) => (
                  <Fragment key={item.labelEn}>
                    <text className={`health-radar-label health-radar-label--${item.index}`} x={item.x} y={item.y - 8} textAnchor={item.anchor}>
                      {label(locale, item.labelZh, item.labelEn)}
                    </text>
                    <text className={`health-radar-score health-radar-score--${item.index}`} x={item.x} y={item.y + 16} textAnchor={item.anchor}>
                      {compactNumber(item.score)}
                    </text>
                  </Fragment>
                ))}
              </svg>
            </div>
          </section>

          <section className={panelClass("share")}>
            {focusButton("share")}
            <h2>{label(locale, "产业链环节热度占比", "Segment heat share")}</h2>
            <div className="chain-share">
              <div className="chain-share__ring">
              <svg viewBox="0 0 210 210">
                <ellipse className="share-orbit share-orbit--outer" cx="105" cy="105" rx="88" ry="70" />
                <ellipse className="share-orbit share-orbit--inner" cx="105" cy="105" rx="60" ry="46" />
                <circle className="share-inner-halo" cx="105" cy="105" r="52" />
                {dashboard.phaseShares.reduce(
                  (state, item, index) => {
                    const start = state.angle;
                    const end = start + (item.percent / 100) * 360;
                    state.nodes.push(<path key={item.phase} d={donutSegment(105, 105, 78, 24, start, end)} className={`share-${index}`} />);
                    state.angle = end;
                    return state;
                  },
                  { angle: 0, nodes: [] as ReactNode[] },
                ).nodes}
                <polygon className="share-core share-core--back" points="105,76 139,94 105,116 71,94" />
                <polygon className="share-core share-core--front" points="71,94 105,116 139,94 139,123 105,148 71,123" />
                <text className="share-core-value" x="105" y="109" textAnchor="middle">{compactNumber(dashboard.scaleAmount, 0)}</text>
                <text className="share-core-label" x="105" y="162" textAnchor="middle">{label(locale, "热度指数", "Heat index")}</text>
              </svg>
              </div>
              <div className="chain-share__legend">
                {dashboard.phaseShares.slice(0, 4).map((item) => (
                  <p key={item.phase}>
                    <span>{label(locale, item.labelZh, item.labelEn)}</span>
                    <strong>{item.percent}%</strong>
                    <i style={{ width: `${Math.max(12, item.percent)}%` }} />
                  </p>
                ))}
              </div>
            </div>
          </section>

          <section className={panelClass("region")}>
            {focusButton("region")}
            <h2>{label(locale, "区域新闻命中分布（TOP5）", "Regional news-hit TOP5")}</h2>
            <div className="chain-region-map">
              <div className="chain-region-map__canvas">
              <svg viewBox="120 80 700 560" role="img" aria-label={label(locale, "广西分市新闻命中地图", "Guangxi city news-hit map")}>
                <path className="province-shadow" d={guangxiOutlinePath} />
                <path className="province-outline" d={guangxiOutlinePath} />
                <g className="province-network" aria-hidden="true">
                  {guangxiNetworkPaths.map((path) => <path key={path} d={path} />)}
                </g>
                <g className="city-regions">
                  {guangxiShapes.map((shape) => {
                    const rankItem = dashboard.regionDistribution.find((item) => regionIdFor(item) === shape.id);
                    const intensity = rankItem ? 0.38 + (rankItem.value / maxRegionValue) * 0.52 : 0;
                    return (
                      <g
                        key={shape.id}
                        className={`${topRegionIds.has(shape.id) ? "is-active" : ""} ${hoveredRegionId === shape.id ? "is-hovered" : ""}`}
                        style={{ "--map-alpha": intensity } as CSSProperties}
                        onMouseEnter={() => showRegionHover(shape.id)}
                        onMouseLeave={clearRegionHover}
                      >
                        <title>{label(locale, `${shape.labelZh}：新闻命中 ${rankItem?.value ?? 0} 篇`, `${shape.labelEn}: ${rankItem?.value ?? 0} news hits`)}</title>
                        <path d={shape.path} />
                        {topRegionIds.has(shape.id) ? <circle className="city-pulse" cx={shape.labelX} cy={shape.labelY} r="12" /> : null}
                        <circle cx={shape.labelX} cy={shape.labelY} r={topRegionIds.has(shape.id) ? 6 : 4} />
                        <text x={shape.labelX} y={shape.labelY - 18}>{label(locale, shape.labelZh, shape.labelEn)}</text>
                      </g>
                    );
                  })}
                </g>
              </svg>
                <div className="chain-region-map__legend" aria-hidden="true">
                  <span>{label(locale, "高", "High")}</span>
                  <i />
                  <span>{label(locale, "低", "Low")}</span>
                </div>
              </div>
              <ol>
                {dashboard.regionDistribution.length ? dashboard.regionDistribution.map((item) => {
                  const itemRegionId = regionIdFor(item);
                  return (
                  <li
                    key={`${item.region}-${item.value}`}
                    className={hoveredRegionId === itemRegionId ? "is-hovered" : ""}
                    style={{ "--region-width": `${Math.max(6, (item.value / maxRegionValue) * 100)}%` } as CSSProperties}
                    onMouseEnter={() => showRegionHover(itemRegionId)}
                    onMouseLeave={clearRegionHover}
                  >
                    <span>{item.region}</span>
                    <em aria-hidden="true" />
                    <strong>{item.value}{label(locale, "篇", "")}</strong>
                  </li>
                  );
                }) : (
                  <li>
                    <span>{label(locale, "暂无城市命中", "No city hits")}</span>
                    <strong>0</strong>
                  </li>
                )}
              </ol>
            </div>
          </section>
        </aside>
      </div>

      <footer className="chain-panorama__footer">
        <span>{label(locale, "数据来源：课题三产业链结构 + 站内公开新闻；所有指数由词典命中、证据强度、时间趋势算法生成", "Data: thesis-defined chain structure + site news; all indices are algorithmic.")}</span>
        <span>{label(locale, "数据更新时间", "Updated")}: {new Date(dataset.updatedAt).toLocaleDateString(locale === "zh" ? "zh-CN" : "en-US")}</span>
        <span>{label(locale, "系统状态：正常运行", "System: normal")}</span>
        <span>{status === "fallback" ? label(locale, "AI：算法回退", "AI: fallback") : label(locale, "AI：DeepSeek研判", "AI: DeepSeek")}</span>
      </footer>
    </section>
  );
}
