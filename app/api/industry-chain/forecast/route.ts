import { NextResponse } from "next/server";
import { hasDeepSeekConfig, requestDeepSeekChat } from "@/lib/ai/deepseek";
import type { IndustryChainDataset, IndustryChainForecast, Locale } from "@/lib/types";

interface ForecastRequestBody {
  locale?: Locale;
  dataset?: IndustryChainDataset;
}

function isLocale(value: unknown): value is Locale {
  return value === "zh" || value === "en";
}

function clampText(value: string, maxLength: number) {
  const normalized = String(value ?? "").replace(/\s+/g, " ").trim();
  return normalized.length <= maxLength ? normalized : `${normalized.slice(0, maxLength - 3)}...`;
}

function fallbackResponse(dataset: IndustryChainDataset) {
  return NextResponse.json({
    forecast: dataset.forecast,
  });
}

function extractJsonObject(value: string) {
  const trimmed = value.trim();
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    return trimmed;
  }
  const matched = trimmed.match(/\{[\s\S]*\}/);
  return matched?.[0] ?? "";
}

function normalizeStringList(value: unknown, fallback: string[]) {
  if (!Array.isArray(value)) {
    return fallback;
  }
  const list = value.map((item) => String(item ?? "").trim()).filter(Boolean).slice(0, 5);
  return list.length ? list : fallback;
}

function buildPrompt(locale: Locale, dataset: IndustryChainDataset) {
  const stageLines = dataset.stages
    .map((stage) =>
      [
        stage.labelZh,
        stage.labelEn,
        `phase=${stage.phase}`,
        `trend=${stage.trend}`,
        `heat=${stage.heatScore}`,
        `growth=${stage.growthRate}`,
        `confidence=${stage.confidence}`,
        `evidence=${stage.evidenceCount}`,
        `opportunities=${stage.opportunitySignals.join("/")}`,
        `risks=${stage.riskSignals.join("/")}`,
      ].join(" | "),
    )
    .join("\n");
  const evidenceLines = dataset.evidenceArticles
    .slice(0, 12)
    .map((article) => `${article.publishedAt.slice(0, 10)} | ${article.sourceName} | ${article.title} | ${clampText(article.summary, 90)}`)
    .join("\n");

  return [
    locale === "zh"
      ? "你是广西地球信息产业链趋势研判助手。只允许基于以下站内结构化指标和证据新闻输出，不要编造站外事实、日期、来源或链接。"
      : "You are an industry-chain trend analyst for this Guangxi geospatial site. Use only the structured site indicators and evidence articles below; do not invent external facts, dates, sources, or links.",
    "Return strict JSON only with these keys: summaryZh, summaryEn, driversZh, driversEn, risksZh, risksEn, recommendationsZh, recommendationsEn.",
    "driversZh/risksZh/recommendationsZh/driversEn/risksEn/recommendationsEn must be arrays of short strings.",
    "",
    "Stages:",
    stageLines,
    "",
    "Evidence articles:",
    evidenceLines,
  ].join("\n");
}

export async function POST(request: Request) {
  let body: ForecastRequestBody | null = null;

  try {
    body = (await request.json()) as ForecastRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const locale = isLocale(body?.locale) ? body.locale : "zh";
  const dataset = body?.dataset;

  if (!dataset?.forecast || !Array.isArray(dataset.stages)) {
    return NextResponse.json({ error: "Missing industry-chain dataset." }, { status: 400 });
  }

  if (!hasDeepSeekConfig()) {
    return fallbackResponse(dataset);
  }

  try {
    const reply = await requestDeepSeekChat({
      temperature: 0.2,
      maxTokens: 900,
      messages: [
        {
          role: "system",
          content: locale === "zh"
            ? "你输出严格 JSON，不要输出 Markdown。"
            : "Return strict JSON only, without Markdown.",
        },
        {
          role: "user",
          content: buildPrompt(locale, dataset),
        },
      ],
    });
    const parsed = JSON.parse(extractJsonObject(reply)) as Partial<IndustryChainForecast>;
    const forecast: IndustryChainForecast = {
      summaryZh: String(parsed.summaryZh ?? dataset.forecast.summaryZh).trim(),
      summaryEn: String(parsed.summaryEn ?? dataset.forecast.summaryEn).trim(),
      driversZh: normalizeStringList(parsed.driversZh, dataset.forecast.driversZh),
      driversEn: normalizeStringList(parsed.driversEn, dataset.forecast.driversEn),
      risksZh: normalizeStringList(parsed.risksZh, dataset.forecast.risksZh),
      risksEn: normalizeStringList(parsed.risksEn, dataset.forecast.risksEn),
      recommendationsZh: normalizeStringList(parsed.recommendationsZh, dataset.forecast.recommendationsZh),
      recommendationsEn: normalizeStringList(parsed.recommendationsEn, dataset.forecast.recommendationsEn),
      model: process.env.DEEPSEEK_MODEL?.trim() || "deepseek-v4-pro",
      generatedAt: new Date().toISOString(),
    };

    return NextResponse.json({ forecast });
  } catch {
    return fallbackResponse(dataset);
  }
}
