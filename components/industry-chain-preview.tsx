import Link from "next/link";
import { withLocale } from "@/lib/site";
import type { IndustryChainPreviewData, Locale } from "@/lib/types";

interface IndustryChainPreviewProps {
  locale: Locale;
  data: IndustryChainPreviewData;
}

export function IndustryChainPreview({ locale, data }: IndustryChainPreviewProps) {
  return (
    <div className="industry-preview industry-preview--screen">
      <div className="industry-preview__screen-head">
        <span>{data.status === "archive" ? (locale === "zh" ? "离线快照" : "Offline archive")
          : data.status === "stale" ? (locale === "zh" ? "上次计算结果" : "Last result")
          : (locale === "zh" ? "全景图谱" : "Panorama")}</span>
        <strong>{locale === "zh" ? "产业链新闻挖掘趋势" : "News-mined industry trend"}</strong>
      </div>
      <div className="industry-preview__screen-chain">
        {data.phases.map((phase) => (
          <Link key={phase.phase} href={withLocale(locale, `/industry-chain#${phase.phase}`)}>
            <span>{locale === "zh" ? phase.labelZh : phase.labelEn}</span>
            <strong>{phase.heatScore}</strong>
          </Link>
        ))}
      </div>
      <div className="industry-preview__screen-metrics">
        <div>
          <span>{locale === "zh" ? "热度指数" : "Heat index"}</span>
          <strong>{Math.round(data.heatIndex)}</strong>
        </div>
        <div>
          <span>{locale === "zh" ? "预测指数" : "Forecast"}</span>
          <strong>{Math.round(data.forecastIndex)}</strong>
        </div>
        <div>
          <span>{locale === "zh" ? "置信指数" : "Confidence"}</span>
          <strong>{Math.round(data.confidence)}</strong>
        </div>
      </div>
    </div>
  );
}
