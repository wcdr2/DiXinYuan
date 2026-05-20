import { notFound } from "next/navigation";
import { WordCloud } from "@/components/word-cloud";
import { getRuntimeWordCloudItems } from "@/lib/backend-data";
import { isLocale } from "@/lib/data";
import { categoryLabels, categoryOrder, getDictionary } from "@/lib/site";
import type { ArticleCategory, Locale, WordCloudItem } from "@/lib/types";

interface WordCloudPageProps {
  params: Promise<{ lang: string }>;
}

const cloudSectionMeta: Array<{
  key: ArticleCategory | "all";
  tone: string;
  code: string;
}> = [
  { key: "all", tone: "all", code: "ALL" },
  { key: "enterprise", tone: "enterprise", code: "ENT" },
  { key: "technology", tone: "technology", code: "TEC" },
  { key: "policy", tone: "policy", code: "POL" },
];

const sectionSummaries: Record<Locale, Record<ArticleCategory | "all", string>> = {
  zh: {
    all: "汇聚最近 30 天全部栏目热词，呈现产业关注中心与外围议题的强弱层级。",
    enterprise: "聚焦企业新闻、机构动向和产业协作信号，观察市场侧的热点变化。",
    technology: "聚焦 GIS、遥感、北斗、实景三维等技术关键词，呈现技术进展的扩散方向。",
    policy: "聚焦自然资源、测绘管理和地方政策信息，跟踪政策观察中的高频主题。",
  },
  en: {
    all: "A 30-day combined view of the strongest terms and surrounding industry signals.",
    enterprise: "Enterprise and institution updates shaped into a market-side signal map.",
    technology: "GIS, remote sensing, Beidou and 3D reality terms organized by attention level.",
    policy: "Policy and governance terms from trusted sources arranged by frequency and reach.",
  },
};

function getSectionTitle(locale: Locale, key: ArticleCategory | "all") {
  const dict = getDictionary(locale);
  return key === "all" ? dict.wordCloud.all : categoryLabels[locale][key];
}

export default async function WordCloudPage({ params }: WordCloudPageProps) {
  const { lang } = await params;

  if (!isLocale(lang)) {
    notFound();
  }

  const dict = getDictionary(lang);
  const [allItems, ...categoryItems] = await Promise.all([
    getRuntimeWordCloudItems("all"),
    ...categoryOrder.map((category) => getRuntimeWordCloudItems(category)),
  ]);
  const categoryItemMap = new Map<ArticleCategory | "all", WordCloudItem[]>([
    ["all", allItems],
    ...categoryOrder.map((category, index) => [category, categoryItems[index]] as const),
  ]);
  const cloudLabel = lang === "zh" ? "词云洞察" : "Word Cloud Insights";
  const sectionNavLabel = lang === "zh" ? "词云板块切换" : "Word cloud sections";

  return (
    <div className="cloud-page cloud-page--fullscreen">
      {cloudSectionMeta.map((meta, index) => {
        const title = getSectionTitle(lang, meta.key);
        const items = categoryItemMap.get(meta.key) ?? [];
        const HeadingTag = index === 0 ? "h1" : "h2";

        return (
          <section
            id={`cloud-section-${meta.key}`}
            key={meta.key}
            className={`cloud-section cloud-section--${meta.tone}`}
            aria-labelledby={`cloud-section-title-${meta.key}`}
          >
            <div className="shell cloud-section__inner">
              <header className="cloud-section__header">
                <span className="cloud-section__index">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <span className="cloud-section__label">{cloudLabel} / WORD CLOUD INSIGHTS</span>
                  <span className="cloud-section__code">{meta.code}</span>
                  <HeadingTag id={`cloud-section-title-${meta.key}`}>{title}</HeadingTag>
                  <p>{sectionSummaries[lang][meta.key]}</p>
                </div>
              </header>
              <WordCloud locale={lang} items={items} variant="dark" mode="insight" maxItems={12} showPrompt={false} />
            </div>
          </section>
        );
      })}
      <nav className="cloud-section-nav" aria-label={sectionNavLabel}>
        {cloudSectionMeta.map((meta, index) => (
          <a key={meta.key} href={`#cloud-section-${meta.key}`} className="cloud-section-nav__link">
            <span>{String(index + 1).padStart(2, "0")}</span>
            {getSectionTitle(lang, meta.key)}
          </a>
        ))}
      </nav>
    </div>
  );
}
