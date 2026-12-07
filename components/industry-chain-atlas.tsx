"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { withLocale } from "@/lib/site";
import type { IndustryChainDataset, IndustryChainPhase, IndustryChainStage, Locale } from "@/lib/types";
import { TrendPlot } from "./industry-chain-charts";
import { IndustryChainNavigation } from "./industry-chain-navigation";
import { ChainDialog, EvidenceList, type ChainEvidence } from "./industry-chain-dialog";
import { chainNumber, DistributionWing, ForecastWing } from "./industry-chain-panels";

type Props = {
  locale: Locale;
  dataset: IndustryChainDataset;
  evidence: ChainEvidence;
  revision: string;
  status: "live" | "stale" | "archive";
  catalogSize: number;
};
type View = IndustryChainPhase | "all" | "cross";
type Pane = "forecast" | "overview" | "stage" | "both" | "first" | "second";
const scenes = [
  { id: "core-hardware", zh: "卫星测绘", en: "Satellite surveying" },
  { id: "spatiotemporal-platform", zh: "时空平台", en: "Data platforms" },
  { id: "asean-cross-border", zh: "东盟跨境", en: "ASEAN trade" },
];
const trends = {
  rising: ["上升", "Rising"],
  stable: ["稳定", "Stable"],
  adjusting: ["调整", "Adjusting"],
  risk_watch: ["风险关注", "Risk watch"],
};

export function IndustryChainAtlas({ locale, dataset, evidence, revision, status, catalogSize }: Props) {
  const t = (zh: string, en: string) => (locale === "zh" ? zh : en);
  const router = useRouter();
  const [disconnected, setDisconnected] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    let checking = false;
    async function check() {
      if (checking || document.hidden) return;
      checking = true;
      try {
        const res = await fetch("/api/industry-chain/revision", { cache: "no-store", signal: controller.signal });
        if (!res.ok) throw new Error("Update unavailable");
        const next = await res.json();
        if (controller.signal.aborted) return;
        // Keep the reports already on screen if the server has restarted offline.
        if (next.status === "archive" && status !== "archive") {
          setDisconnected(true);
        } else {
          setDisconnected(false);
          if (next.revision !== revision || next.status !== status) router.refresh();
        }
      } catch {
        if (!controller.signal.aborted) setDisconnected(true);
      } finally {
        checking = false;
      }
    }
    const timer = window.setInterval(check, 30_000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, [revision, status, router]);
  const sourceLabel = status === "archive" ? t("离线快照", "Offline archive")
    : disconnected || status === "stale" ? t("连接中断 · 上次结果", "Offline · last result")
    : t("新闻库计算", "News analysis");
  const d = dataset.dashboard;
  const stages = useMemo(
    () => dataset.stages.map((s) => ({ ...s, articleIds: [...new Set(s.articleIds)] })),
    [dataset.stages],
  );
  const stageMap = useMemo(() => new Map(stages.map((s) => [s.id, s])), [stages]);
  const years = useMemo(() => (d?.trendSeries ?? []).slice().sort((a, b) => a.year - b.year), [d]);
  const defaultStage = stageMap.get(dataset.summary.strongestStageId) ?? stages[0];
  const [selectedId, setSelected] = useState<string>();
  const [peerId, setPeer] = useState<string>();
  const [group, setGroup] = useState<View>("all");
  const [showRelated, setRelated] = useState(false);
  const [year, setYear] = useState(years.at(-1)?.year);
  const [pane, setPane] = useState<Pane | null>(null);
  const compareButton = useRef<HTMLButtonElement>(null);
  const leaveButton = useRef<HTMLButtonElement>(null);
  const stage = (selectedId && stageMap.get(selectedId)) || defaultStage;
  const peer = peerId ? stageMap.get(peerId) : undefined;
  const index = Math.max(
    0,
    years.findIndex((row) => row.year === year),
  );
  const row = years[index];
  const sets = useMemo(() => new Map(stages.map((s) => [s.id, new Set(s.articleIds)])), [stages]);
  const neighbors = useMemo(() => {
    if (!stage) return [];
    const own = sets.get(stage.id)!;
    return stages
      .filter((s) => s.id !== stage.id)
      .map((other) => ({
        stage: other,
        count: other.articleIds.filter((id) => own.has(id)).length,
      }))
      .sort((a, b) => b.count - a.count);
  }, [stages, stage, sets]);

  const shared = peer && stage ? stage.articleIds.filter((id) => sets.get(peer.id)!.has(id)) : [];
  const onlyFirst = peer && stage ? stage.articleIds.filter((id) => !sets.get(peer.id)!.has(id)) : [];
  const onlySecond = peer && stage ? peer.articleIds.filter((id) => !sets.get(stage.id)!.has(id)) : [];
  const curated = [...new Set(dataset.evidenceArticles.map((a) => a.id))];
  const snapshotDate = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(dataset.updatedAt));
  const name = (s: IndustryChainStage) => t(s.labelZh, s.labelEn);
  const percent = (n: number) => (n > 0 ? "+" : "") + n + "%";

  function selectGroup(next: View) {
    const focus =
      next === "all"
        ? defaultStage
        : next === "cross"
          ? stageMap.get("asean-cross-border")
          : stages.filter((s) => s.phase === next).sort((a, b) => b.heatScore - a.heatScore)[0];
    if (!focus) return;
    setGroup(next);
    setPeer(undefined);
    setSelected(focus.id);
    setRelated(next !== "all");
  }
  function selectStage(id: string) {
    const s = stageMap.get(id);
    if (!s) return;
    if (peer) {
      if (id !== stage?.id) setPeer(id);
      return;
    }
    setSelected(id);
    setRelated(true);
    if (group !== s.phase && !(group === "cross" && id === "asean-cross-border")) setGroup("all");
  }
  function compare(id: string) {
    if (id === stage?.id || !stageMap.has(id)) return;
    setSelected(stage?.id);
    setPeer(id);
    setRelated(true);
    requestAnimationFrame(() => leaveButton.current?.focus({ preventScroll: true }));
  }
  function exitCompare() {
    setPeer(undefined);
    requestAnimationFrame(() => compareButton.current?.focus({ preventScroll: true }));
  }
  function node(s: IndustryChainStage) {
    const slot = peer
      ? s.id === stage?.id
        ? t("基准", "Base")
        : s.id === peer.id
          ? t("对照", "Peer")
          : ""
      : "";
    const feedback = s.phase === "feedback";
    return (
      <button
        key={s.id}
        className={feedback ? undefined : "stage"}
        data-node={s.id}
        data-slot={slot}
        aria-label={name(s)}
        aria-pressed={s.id === stage?.id || s.id === peer?.id}
        onClick={() => selectStage(s.id)}
      >
        {feedback ? (
          name(s)
        ) : (
          <>
            <b>{name(s)}</b>
            <span className="keywords">{s.keywords.slice(0, 2).join(" · ")}</span>
            <span className="node-data">
              <span>
                {t("热度", "Heat")} {s.heatScore}
              </span>
              <span>
                {t("证据", "Reports")} {s.articleIds.length}
              </span>
              <em className={s.growthRate < 0 ? "down" : "up"}>
                {s.growthRate < 0 ? "↓" : "↑"} {Math.abs(s.growthRate)}%
              </em>
            </span>
          </>
        )}
      </button>
    );
  }
  const groups = dataset.phases.map((p) => {
    // Keep newly added stages visible when reading snapshots with an older stageIds list.
    const ordered = new Set([
      ...(p.stageIds ?? []),
      ...stages.filter((s) => s.phase === p.phase).map((s) => s.id),
    ]);
    return {
      ...p,
      nodes: Array.from(ordered)
        .map((id) => stageMap.get(id))
        .filter((s): s is IndustryChainStage => s?.phase === p.phase),
    };
  });
  const dimmed = (phase: IndustryChainPhase) =>
    !peer && group !== "all" && phase !== (group === "cross" ? "downstream" : group);
  const metrics =
    stage && peer
      ? [
          [t("热度", "Heat"), stage.heatScore, peer.heatScore],
          [t("证据篇数", "Reports"), stage.articleIds.length, peer.articleIds.length],
          [t("增速", "Growth"), percent(stage.growthRate), percent(peer.growthRate)],
          [t("置信度", "Confidence"), stage.confidence, peer.confidence],
        ]
      : [];
  const buckets = [
    { key: "both", label: t("共同报道", "Shared"), ids: shared },
    { key: "first", label: t("仅基准链段", "Base only"), ids: onlyFirst },
    { key: "second", label: t("仅对照链段", "Peer only"), ids: onlySecond },
  ] as const;
  const bucket = buckets.find((b) => b.key === pane);
  const dialogIds = bucket?.ids ?? (pane === "overview" ? curated : (stage?.articleIds ?? []));
  const dialogTitle =
    pane === "forecast"
      ? t("热度趋势与模型回测", "Heat trends and backtesting")
      : (bucket?.label ??
          (pane === "overview" ? t("概览证据新闻", "Overview evidence") : stage ? name(stage) : "")) +
        " · " +
        dialogIds.length +
        t(" 篇", " reports");
  const nav: [View, string][] = [
    ["all", t("总览", "Overview")],
    ["upstream", t("上游", "Upstream")],
    ["midstream", t("中游", "Midstream")],
    ["downstream", t("下游", "Downstream")],
    ["cross", t("跨境合作", "Cross-border")],
  ];

  return (
    <div id="gx-chain-panorama" lang={locale}>
      <header className="mast">
        <Link className="brand" href={withLocale(locale)} aria-label={t("返回首页", "Go to homepage")}>
          GX<span>GEO</span>
        </Link>
        <h1>{t("广西地球空间信息产业链全景图谱", "Guangxi Geospatial Industry Chain")}</h1>
        <nav className="view-nav" aria-label={t("产业链视图", "Industry chain views")}>
          {nav.map(([key, label]) => (
            <button
              key={key}
              aria-pressed={group === key}
              disabled={key === "cross" && !stageMap.has("asean-cross-border")}
              onClick={() => selectGroup(key)}
            >
              {label}
            </button>
          ))}
          <button onClick={() => setPane("forecast")}>{t("分析预测", "Forecast")}</button>
        </nav>
        <span className="year-range">{years.length ? years[0].year + " — " + years.at(-1)?.year : "—"}</span>
        <IndustryChainNavigation locale={locale} />
      </header>
      <div className="instrument">
        <ForecastWing
          t={t}
          d={d}
          stages={stages.length}
          curated={curated.length}
          openCurated={() => setPane("overview")}
          openForecast={() => setPane("forecast")}
          years={years}
          index={index}
          chooseYear={setYear}
        />
        <section className="core" aria-label={t("产业链总览图", "Industry chain panorama")}>
          <div
            className="landscape"
            role="group"
            aria-label={t("从产业场景探索链段", "Explore industry scenes")}
          >
            {scenes
              .filter((s) => stageMap.has(s.id))
              .map((s) => (
                <button
                  key={s.id}
                  className="scene-pin"
                  aria-pressed={s.id === (peer?.id ?? stage?.id)}
                  onClick={() => selectStage(s.id)}
                >
                  <i />
                  {t(s.zh, s.en)}
                </button>
              ))}
          </div>
          <div className="phases">
            {groups
              .filter((p) => p.phase !== "feedback")
              .map((p, i) => (
                <section key={p.phase} className={"phase" + (dimmed(p.phase) ? " dim-group" : "")}>
                  <div className="phase-head">
                    <span className="phase-no">{String(i + 1).padStart(2, "0")}</span>
                    <h2>{t(p.labelZh, p.labelEn)}</h2>
                  </div>
                  <div className="stage-list">{p.nodes.map(node)}</div>
                </section>
              ))}
          </div>
          <div className={"feedback" + (dimmed("feedback") ? " dim-group" : "")}>
            <div className="loop-title">
              <span />
              <h2>{t("反馈治理", "Feedback and governance")}</h2>
              <span />
            </div>
            <div className="loop-nodes">{groups.find((p) => p.phase === "feedback")?.nodes.map(node)}</div>
          </div>
          <div className="research">
            {peer && stage ? (
              <section className="research-unit comparison" aria-label={t("链段对比", "Compare stages")}>
                <div className="panel-title">
                  <h2>{t("链段对比", "Compare stages")}</h2>
                  <button className="text-action" ref={leaveButton} onClick={exitCompare}>
                    {t("退出对比", "Close comparison")} ×
                  </button>
                </div>
                <div className="pair-titles">
                  <strong>{name(stage)}</strong>
                  <span>{t("与", "vs.")}</span>
                  <strong data-b>{name(peer)}</strong>
                  <small>{t("点击图中链段可更换对照", "Select a stage to change the comparison")}</small>
                </div>
                <div className="pair-values" aria-live="polite">
                  {metrics.map(([label, a, b]) => (
                    <div key={label}>
                      <small>{label}</small>
                      <p>
                        <b>{a}</b>
                        <span> / </span>
                        <b>{b}</b>
                      </p>
                    </div>
                  ))}
                </div>
                <div className="pair-evidence">
                  {buckets.map((b) => (
                    <button key={b.key} onClick={() => setPane(b.key)}>
                      {b.label} {b.ids.length}
                      {t(" 篇", "")} ↗
                    </button>
                  ))}
                </div>
              </section>
            ) : (
              <>
                <section className="research-unit drivers">
                  <div className="panel-title">
                    <h2>{t("驱动因素权重", "Driver weights")}</h2>
                  </div>
                  <div className="bars">
                    {d?.driverWeights?.map((w) => (
                      <div className="bar-row" key={w.labelEn}>
                        <span>{t(w.labelZh, w.labelEn)}</span>
                        <span className="track">
                          <i
                            style={{
                              width:
                                (w.weight / Math.max(0.01, ...d.driverWeights.map((v) => v.weight))) * 100 +
                                "%",
                            }}
                          />
                        </span>
                        <b>{w.weight.toFixed(2)}</b>
                      </div>
                    ))}
                  </div>
                </section>
                <section className="research-unit sentiment">
                  <div className="panel-title">
                    <h2>{t("新闻情感走势", "News sentiment")}</h2>
                    <small>
                      {row?.year} · {row?.actual != null ? t("历史", "Observed") : t("预测", "Forecast")}
                    </small>
                  </div>
                  <div className="legend">
                    {[
                      [t("正向", "Pos."), row?.sentimentPositive, ""],
                      [t("中性", "Neutral"), row?.sentimentNeutral, "neutral"],
                      [t("负向", "Neg."), row?.sentimentNegative, "negative"],
                    ].map(([label, v, cls]) => (
                      <span key={label}>
                        <i className={String(cls)} />
                        {label} <b>{v ?? "—"}%</b>
                      </span>
                    ))}
                  </div>
                  <TrendPlot
                    series={years}
                    year={row?.year}
                    onYear={setYear}
                    sentiment
                    label={t("各年度新闻情感占比", "News sentiment by year")}
                  />
                </section>
                <section className="research-unit detail" aria-live="polite">
                  <div className="panel-title">
                    <h2>{t("选中链段", "Selected stage")}</h2>
                    {!!neighbors.length && (
                      <button
                        ref={compareButton}
                        className="text-action"
                        onClick={() => compare(neighbors[0].stage.id)}
                      >
                        {t("对比链段", "Compare")} ⇄
                      </button>
                    )}
                  </div>
                  {stage && (
                    <>
                      <h3>{name(stage)}</h3>
                      <p>{t(stage.descriptionZh, stage.descriptionEn)}</p>
                      <div className="detail-stat">
                        {t("趋势", "Trend ")}
                        {trends[stage.trend]?.[locale === "zh" ? 0 : 1]} · {t("置信度", "Confidence")}{" "}
                        {stage.confidence}
                      </div>
                      <button className="evidence-btn" onClick={() => setPane("stage")}>
                        {t(
                          "查看 " + stage.articleIds.length + " 篇证据新闻",
                          "View " + stage.articleIds.length + " reports",
                        )}{" "}
                        ↗
                      </button>
                    </>
                  )}
                </section>
              </>
            )}
          </div>
        </section>
        <DistributionWing
          t={t}
          locale={locale}
          d={d}
          stage={stage}
          peerId={peer?.id}
          related={neighbors.filter((v) => v.count > 0).slice(0, 3)}
          showRelated={showRelated}
          toggle={() => setRelated(!showRelated)}
          compare={compare}
          selectPhase={selectGroup}
        />
      </div>
      <footer>
        <span>
          GXGEO <b>/</b> {t("广西地球信息产业发展研究", "Guangxi Geospatial Industry Research")}
        </span>
        <span>
          {sourceLabel} <b>·</b> {catalogSize} {t("篇入模", "reports scanned")} <b>·</b>{" "}
          <time dateTime={dataset.updatedAt}>{snapshotDate}</time>
        </span>
      </footer>
      {pane && (
        <ChainDialog
          title={dialogTitle}
          scope={
            bucket && stage && peer
              ? name(stage) + " × " + name(peer)
              : sourceLabel + " · " + snapshotDate + " (UTC+8)"
          }
          closeLabel={t("关闭弹窗", "Close dialog")}
          onClose={() => setPane(null)}
        >
          {pane === "forecast" ? (
            <>
              <p>
                {t(
                  "实线表示历史新闻热度，虚线表示基于本期快照推算的热度。",
                  "Solid lines show historical news heat. Dashed lines show projections from this snapshot.",
                )}
              </p>
              <table>
                <thead>
                  <tr>
                    {[t("年份", "Year"), t("数据性质", "Series"), t("热度指数", "Heat index")].map((v) => (
                      <th key={v}>{v}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {years.map((r) => (
                    <tr key={r.year}>
                      <td>{r.year}</td>
                      <td>{r.actual != null ? t("历史", "Observed") : t("预测", "Predicted")}</td>
                      <td>{chainNumber(r.actual ?? r.predicted, 1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {d?.evaluation && (
                <p>
                  MAPE {d.evaluation.mape}% · RMSE {d.evaluation.rmse} · R² {d.evaluation.r2} ·{" "}
                  {t("准确率", "Accuracy")} {d.evaluation.accuracy}%
                </p>
              )}
              {dataset.forecast && <p>{t(dataset.forecast.summaryZh, dataset.forecast.summaryEn)}</p>}
            </>
          ) : (
            <>
              {pane === "overview" && (
                <p>
                  {t(
                    "本期概览收录的代表性新闻。同一篇报道可以关联多个链段。",
                    "Representative reports in this snapshot. One report can cover multiple stages.",
                  )}
                </p>
              )}
              {pane === "stage" && stage && (
                <>
                  <p>{t(stage.descriptionZh, stage.descriptionEn)}</p>
                  {stage.opportunitySignals.length > 0 && (
                    <p>
                      {t("机会信号", "Opportunities")} · {stage.opportunitySignals.join(" / ")}
                    </p>
                  )}
                  {stage.riskSignals.length > 0 && (
                    <p>
                      {t("风险信号", "Risks")} · {stage.riskSignals.join(" / ")}
                    </p>
                  )}
                </>
              )}
              <EvidenceList ids={dialogIds} articles={evidence} chinese={locale === "zh"} />
            </>
          )}
        </ChainDialog>
      )}
    </div>
  );
}
