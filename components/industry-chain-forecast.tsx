"use client";

import { useEffect, useMemo, useState } from "react";
import type { IndustryChainDataset, IndustryChainForecast, Locale } from "@/lib/types";

interface IndustryChainForecastPanelProps {
  locale: Locale;
  dataset: IndustryChainDataset;
}

interface ForecastResponse {
  forecast: IndustryChainForecast;
  error?: string;
}

export function IndustryChainForecastPanel({ locale, dataset }: IndustryChainForecastPanelProps) {
  const [forecast, setForecast] = useState(dataset.forecast);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "fallback">("idle");
  const payload = useMemo(
    () => ({
      locale,
      dataset,
    }),
    [dataset, locale],
  );

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");

    fetch("/api/industry-chain/forecast", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    })
      .then(async (response) => {
        const body = (await response.json().catch(() => null)) as ForecastResponse | null;
        if (cancelled) {
          return;
        }
        if (response.ok && body?.forecast) {
          setForecast(body.forecast);
          setStatus(body.forecast.model === "deterministic-fallback" ? "fallback" : "ready");
          return;
        }
        setForecast(dataset.forecast);
        setStatus("fallback");
      })
      .catch(() => {
        if (!cancelled) {
          setForecast(dataset.forecast);
          setStatus("fallback");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [dataset, payload]);

  const summary = locale === "zh" ? forecast.summaryZh : forecast.summaryEn;
  const drivers = locale === "zh" ? forecast.driversZh : forecast.driversEn;
  const risks = locale === "zh" ? forecast.risksZh : forecast.risksEn;
  const recommendations = locale === "zh" ? forecast.recommendationsZh : forecast.recommendationsEn;

  return (
    <section className="chain-forecast" aria-label={locale === "zh" ? "AI 趋势研判" : "AI trend forecast"}>
      <div className="chain-forecast__head">
        <div>
          <p className="section-kicker">{locale === "zh" ? "DeepSeek AI" : "DeepSeek AI"}</p>
          <h2>{locale === "zh" ? "趋势研判" : "Trend Forecast"}</h2>
        </div>
        <span data-status={status}>
          {status === "loading"
            ? locale === "zh" ? "生成中" : "Generating"
            : forecast.model === "deterministic-fallback"
              ? locale === "zh" ? "算法回退" : "Fallback"
              : forecast.model}
        </span>
      </div>
      <p className="chain-forecast__summary">{summary}</p>
      <div className="chain-forecast__grid">
        <div>
          <strong>{locale === "zh" ? "关键驱动" : "Drivers"}</strong>
          {drivers.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
        <div>
          <strong>{locale === "zh" ? "风险提示" : "Risk Watch"}</strong>
          {risks.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
        <div>
          <strong>{locale === "zh" ? "建议关注" : "Recommendations"}</strong>
          {recommendations.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
      </div>
    </section>
  );
}
