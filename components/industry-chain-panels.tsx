import type { CSSProperties } from "react";
import { HealthRadar, RegionHits, TrendPlot } from "./industry-chain-charts";
import type {
  IndustryChainDashboard,
  IndustryChainPhase,
  IndustryChainStage,
  IndustryChainTrendPoint,
  Locale,
} from "@/lib/types";

export function chainNumber(value: number | undefined, decimals = 0) {
  return typeof value === "number" && Number.isFinite(value)
    ? value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    : "—";
}

export type ChainLabel = (zh: string, en: string) => string;
type LeftProps = {
  t: ChainLabel;
  d: IndustryChainDashboard;
  stages: number;
  curated: number;
  openCurated: () => void;
  openForecast: () => void;
  years: IndustryChainTrendPoint[];
  index: number;
  chooseYear: (n: number) => void;
};
export function ForecastWing({
  t,
  d,
  stages,
  curated,
  openCurated,
  openForecast,
  years,
  index,
  chooseYear,
}: LeftProps) {
  const row = years[index];
  const evals = d?.evaluation;
  return (
    <aside className="left-wing" aria-label={t("概览与趋势", "Overview and trends")}>
      <section className="wing overview">
        <div className="panel-title">
          <h2>{t("产业链新闻概览", "Industry news")}</h2>
          <small>{d?.baseYear}</small>
        </div>
        <div className="main-number">{chainNumber(d?.scaleAmount, 1)}</div>
        <div className="metric-label">{t("新闻热度总指数", "News heat index")}</div>
        <div className="overview-list">
          <div>
            <span>{t("产业链样本", "News sample")}</span>
            <strong>
              {chainNumber(d?.enterpriseCount)} <small>{t("篇", "reports")}</small>
            </strong>
          </div>
          <button onClick={openCurated}>
            <span>{t("概览证据新闻", "Overview evidence")} ↗</span>
            <strong>
              {curated} <small>{t("篇", "reports")}</small>
            </strong>
          </button>
          <div>
            <span>{t("覆盖城市 / 分析链段", "Cities / stages")}</span>
            <strong>
              {chainNumber(d?.coveredCities)} <small>{t("城", "")}</small> / {stages}{" "}
              <small>{t("段", "")}</small>
            </strong>
          </div>
        </div>
      </section>
      <section className="wing outlook">
        <div className="panel-title">
          <h2>{t("产业链趋势预测", "Trend forecast")}</h2>
          <button onClick={openForecast} aria-label={t("查看预测数据与回测指标", "Explore forecast data")}>
            ↗
          </button>
        </div>
        <div className="prediction">
          <div>
            <strong>{chainNumber(row?.actual ?? row?.predicted, 1)}</strong>
            <span>
              {row?.year}{" "}
              {row?.actual != null
                ? t("年历史热度指数", "observed index")
                : t("年预测热度指数", "predicted index")}
            </span>
          </div>
          <div>
            <strong>
              {chainNumber(d?.cagr, 1)}
              <small>%</small>
            </strong>
            <span>{t("年均趋势增速", "Annual trend growth")}</span>
          </div>
        </div>
        <div className="legend">
          <span>
            <i />
            {t("历史热度", "Observed")}
          </span>
          <span>
            <i className="dashed" />
            {t("趋势预测", "Predicted")}
          </span>
        </div>
        <div className="line-plot">
          <TrendPlot
            series={years}
            year={row?.year}
            label={t("年度新闻热度指数", "Annual news heat index")}
            onYear={chooseYear}
          />
        </div>
        <label className="year-scrub">
          <span>{t("查看年份", "Year")}</span>
          <input
            type="range"
            min="0"
            max={Math.max(0, years.length - 1)}
            value={index}
            disabled={years.length < 2}
            aria-label={t("查看趋势年份", "Trend year")}
            aria-valuetext={String(row?.year ?? "—")}
            onChange={(e) => chooseYear(years[Number(e.target.value)].year)}
          />
          <output>{row?.year ?? "—"}</output>
        </label>
        <div className="minor-label">{t("模型回测", "Backtesting")}</div>
        <div className="backtest">
          {[
            ["MAPE", evals?.mape == null ? "—" : evals.mape + "%"],
            ["RMSE", evals?.rmse ?? "—"],
            ["R²", evals?.r2 ?? "—"],
            [t("准确率", "Accuracy"), evals?.accuracy == null ? "—" : evals.accuracy + "%"],
          ].map(([label, value]) => (
            <div key={label}>
              <span>{label}</span>
              <b>{value}</b>
            </div>
          ))}
        </div>
      </section>
    </aside>
  );
}

type RightProps = {
  t: ChainLabel;
  locale: Locale;
  d: IndustryChainDashboard;
  stage?: IndustryChainStage;
  peerId?: string;
  related: { stage: IndustryChainStage; count: number }[];
  showRelated: boolean;
  toggle: () => void;
  compare: (id: string) => void;
  selectPhase: (phase: IndustryChainPhase) => void;
};
export function DistributionWing({
  t,
  locale,
  d,
  stage,
  peerId,
  related,
  showRelated,
  toggle,
  compare,
  selectPhase,
}: RightProps) {
  const colors = ["#65dcd1", "#579cda", "#88cddd", "#7392ad"];
  const shares = d?.phaseShares ?? [];
  let end = 0;
  const gradient = shares
    .map((s, i) => {
      const start = end;
      end += s.percent;
      return colors[i % colors.length] + " " + start + "% " + end + "%";
    })
    .join(",");
  return (
    <aside className="right-wing" aria-label={t("健康度与分布", "Health and distribution")}>
      <section className="wing health">
        <div className="panel-title">
          <h2>{t("产业链健康度", "Industry health")}</h2>
          <small>{d?.baseYear}</small>
        </div>
        <div className="health-body">
          <div className="health-score">
            <strong>{chainNumber(d?.healthIndex, 1)}</strong>
            <span>{t("健康指数", "Health index")}</span>
          </div>
          {d && <HealthRadar dashboard={d} locale={locale} />}
        </div>
      </section>
      <section className="wing share">
        <div className="panel-title">
          <h2>
            {showRelated ? t("有共同报道的链段", "Shared coverage") : t("产业环节热度占比", "Heat by phase")}
          </h2>
          <button className="text-action" onClick={toggle}>
            {showRelated ? t("看占比", "Shares") : t("看关联", "Related")} ↗
          </button>
        </div>
        {showRelated ? (
          <div className="related">
            <p>{stage && t("与「" + stage.labelZh + "」共同出现", "Reported alongside " + stage.labelEn)}</p>
            <div className="related-rows">
              {related.length ? (
                related.map(({ stage: s, count }) => (
                  <button
                    key={s.id}
                    aria-label={t(
                      "对比" + s.labelZh + "，共同报道 " + count + " 篇",
                      "Compare " + s.labelEn + ", " + count + " shared reports",
                    )}
                    aria-pressed={peerId === s.id}
                    onClick={() => compare(s.id)}
                  >
                    <span>{t(s.labelZh, s.labelEn)}</span>
                    <span className="track">
                      <i style={{ width: (count / related[0].count) * 100 + "%" }} />
                    </span>
                    <strong>
                      {count} {t("篇", "")} ›
                    </strong>
                  </button>
                ))
              ) : (
                <small>{t("本期暂无共同报道", "No shared reports in this snapshot")}</small>
              )}
            </div>
          </div>
        ) : (
          <div className="share-view">
            <div
              className="donut"
              style={
                {
                  "--phase-shares": gradient ? "conic-gradient(" + gradient + ")" : "#254653",
                } as CSSProperties
              }
            >
              <div>
                <b>{shares.length}</b>
                <span>{t("产业环节", "phases")}</span>
              </div>
            </div>
            <div className="share-list">
              {shares.map((s, i) => (
                <button key={s.phase} onClick={() => selectPhase(s.phase)}>
                  <i className="swatch" style={{ background: colors[i % colors.length] }} />
                  <span>{t(s.labelZh, s.labelEn)}</span>
                  <b>{s.percent}%</b>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
      <section className="wing regions">
        <div className="panel-title">
          <h2>{t("地市新闻命中", "City coverage")}</h2>
          <small>TOP 5</small>
        </div>
        {d?.regionDistribution?.length ? (
          <RegionHits rows={d.regionDistribution} locale={locale} />
        ) : (
          <p>{t("本期暂无地市分布", "City distribution unavailable")}</p>
        )}
      </section>
    </aside>
  );
}
