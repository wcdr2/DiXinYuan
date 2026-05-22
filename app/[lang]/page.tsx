import Link from "next/link";
import { notFound } from "next/navigation";
import { IndustryChainPreview } from "@/components/industry-chain-preview";
import { MapPreview } from "@/components/map-preview";
import { WordCloud } from "@/components/word-cloud";
import {
  getRuntimeArticles,
  getRuntimeGraphPreview,
  getRuntimeIndustryChainPreviewData,
  getRuntimeMapDataset,
  getRuntimeSources,
  getRuntimeWordCloudItems,
} from "@/lib/backend-data";
import {
  formatDate,
  isLocale,
} from "@/lib/data";
import {
  categoryLabels,
  categoryOrder,
  getArticleHref,
  getCoverSurface,
  getDictionary,
  withLocale,
} from "@/lib/site";

interface HomePageProps {
  params: Promise<{ lang: string }>;
}

function getDateBadge(lang: string, value: string) {
  const date = new Date(value);

  if (lang === "zh") {
    return {
      month: `${date.getMonth() + 1}月`,
      day: String(date.getDate()).padStart(2, "0"),
    };
  }

  return {
    month: date.toLocaleString("en-US", { month: "short" }).toUpperCase(),
    day: String(date.getDate()).padStart(2, "0"),
  };
}

export default async function HomePage({ params }: HomePageProps) {
  const { lang } = await params;

  if (!isLocale(lang)) {
    notFound();
  }

  const dict = getDictionary(lang);
  const [articles, graphPreview, industryChainPreview, mapDataset, wordCloudItems, sources] = await Promise.all([
    getRuntimeArticles(),
    getRuntimeGraphPreview(),
    getRuntimeIndustryChainPreviewData(),
    getRuntimeMapDataset(),
    getRuntimeWordCloudItems("all"),
    getRuntimeSources(),
  ]);
  const featured = articles.slice(0, 3);
  const wordCloud = wordCloudItems.slice(0, 14);
  const highlightedSources = sources.slice(0, 6);
  const latestByCategory = categoryOrder.map((category) => ({
    category,
    items: articles.filter((article) => article.category === category).slice(0, 4),
  }));

  const leadStory = featured[0];
  const leadCover = getCoverSurface(leadStory?.coverImage);
  const supportStories = featured.slice(1, 4);
  const latestFeed = articles.slice(0, 5);
  const guangxiArticles = articles.filter((article) => article.isGuangxiRelated).length;
  const activeSources = sources.filter((source) => source.isActive).length || sources.length;
  const priorityCities = mapDataset.metrics.priorityRegionCount;
  const latestUpdate = articles[0]?.publishedAt;
  const overviewMetrics = [
    {
      label: dict.hero.statArticles,
      value: articles.length,
      detail: lang === "zh" ? `${guangxiArticles} 条广西相关` : `${guangxiArticles} Guangxi-linked`,
    },
    {
      label: dict.hero.statSources,
      value: activeSources,
      detail: lang === "zh" ? "权威来源白名单" : "trusted whitelist",
    },
    {
      label: dict.hero.statGraph,
      value: graphPreview.entityCount,
      detail: lang === "zh" ? `${graphPreview.edgeCount} 条关系边` : `${graphPreview.edgeCount} relations`,
    },
    {
      label: dict.hero.statUpdate,
      value: latestUpdate ? formatDate(lang, latestUpdate) : "-",
      detail: lang === "zh" ? `${priorityCities} 个重点城市` : `${priorityCities} priority cities`,
    },
  ];
  const researchLanes = [
    {
      label: dict.home.spotlight,
      value: featured.length,
      detail: lang === "zh" ? "新闻动态" : "news signals",
    },
    {
      label: dict.home.analytics,
      value: mapDataset.metrics.cityCount,
      detail: lang === "zh" ? "城市专题视图" : "city views",
    },
    {
      label: dict.home.trust,
      value: highlightedSources.length,
      detail: lang === "zh" ? "首页展示来源" : "featured sources",
    },
  ];
  const moreLabel = lang === "zh" ? "更多" : "More";

  return (
    <div className="page-stack page-stack--home">
      <section className="home-hero home-hero--reference home-hero--cockpit">
        <div className="home-hero__gridline" aria-hidden="true" />
        <div className="shell home-hero__inner home-hero__inner--reference">
          <div className="home-hero__orb" aria-hidden="true" />
          <div className="home-hero__layout">
            <div className="home-hero__center home-hero__center--reference">
              <div className="home-hero__rule" aria-hidden="true" />
              <p className="section-kicker">{dict.hero.eyebrow}</p>
              <h1 className="home-hero__title">
                <span className="home-hero__title-line">
                  <span>{dict.hero.titleTop}</span>
                </span>
                <span className="home-hero__title-line home-hero__title-line--bottom">
                  <span>{dict.hero.titleBottom}</span>
                </span>
              </h1>
              <p className="home-hero__summary">{dict.hero.summary}</p>
              <div className="hero-actions home-hero__actions">
                <Link href={withLocale(lang, "/news")} className="button-primary">
                  {dict.hero.primaryCta}
                </Link>
                <Link href={withLocale(lang, "/knowledge-graph")} className="button-secondary button-secondary--ghost">
                  {dict.hero.secondaryCta}
                </Link>
              </div>
              <div className="home-hero__rule home-hero__rule--lower" aria-hidden="true" />
            </div>
            <aside className="home-command-card" aria-label={lang === "zh" ? "研究总览" : "Research overview"}>
              <div className="home-command-card__header">
                <p className="section-kicker">{lang === "zh" ? "研究总览" : "Research Console"}</p>
                <span>{lang === "zh" ? "实时结构化视图" : "Structured live view"}</span>
              </div>
              <div className="home-command-card__scan" aria-hidden="true" />
              <div className="home-command-card__lanes">
                {researchLanes.map((item) => (
                  <div key={item.label} className="home-command-lane">
                    <span>{item.label}</span>
                    <strong>{item.value}</strong>
                    <small>{item.detail}</small>
                  </div>
                ))}
              </div>
            </aside>
          </div>
          <div className="home-hero__metrics home-research-metrics">
            {overviewMetrics.map((metric) => (
              <div key={metric.label} className="metric-box home-research-metric">
                <span>{metric.label}</span>
                <strong>{metric.value}</strong>
                <small>{metric.detail}</small>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="home-section home-section--lead">
        <div className="shell home-screen home-screen--news">
          <div className="home-screen__heading">
            <div>
              <p className="section-kicker">{dict.home.spotlight}</p>
              <h2>{dict.sections.latest}</h2>
            </div>
            <Link href={withLocale(lang, "/news")} className="text-link">
              {dict.cards.allNews}
            </Link>
          </div>
          <div className="home-lead-grid">
            <article className="card-panel home-spotlight home-spotlight--featured">
              {leadStory ? (
                <>
                  <div className={`home-spotlight__media ${leadCover.className}`} style={leadCover.style} aria-hidden="true" />
                  <div className="home-spotlight__content">
                    <div className="article-meta-row">
                      <span className={`category-pill category-pill--${leadStory.category}`}>
                        {categoryLabels[lang][leadStory.category]}
                      </span>
                      <span>{formatDate(lang, leadStory.publishedAt)}</span>
                    </div>
                    <h3 className="home-spotlight__title">
                      <Link href={getArticleHref(lang, leadStory)}>{leadStory.title}</Link>
                    </h3>
                    <p className="panel-note">{leadStory.summary}</p>
                    <div className="article-card__footer article-card__footer--wide">
                      <span className="article-source">{leadStory.sourceName}</span>
                      <Link href={getArticleHref(lang, leadStory)} className="text-link">
                        {dict.cards.readMore}
                      </Link>
                    </div>
                  </div>
                </>
              ) : null}
            </article>

            <aside className="card-panel home-latest">
              <div className="section-heading-row">
                <div>
                  <p className="section-kicker">{lang === "zh" ? "动态流" : "Signal Stream"}</p>
                  <h2>{dict.home.latestRail}</h2>
                </div>
              </div>
              <div className="latest-feed">
                {latestFeed.map((article) => {
                  const badge = getDateBadge(lang, article.publishedAt);
                  return (
                    <Link key={article.id} href={getArticleHref(lang, article)} className="latest-feed__item">
                      <span className="latest-feed__date">
                        <small>{badge.month}</small>
                        <strong>{badge.day}</strong>
                      </span>
                      <span className="latest-feed__copy">
                        <strong>{article.title}</strong>
                        <small>{article.sourceName}</small>
                      </span>
                    </Link>
                  );
                })}
              </div>
            </aside>
          </div>
          {supportStories.length > 0 ? (
            <div className="home-spotlight__support home-signal-strip">
              {supportStories.map((article) => (
                <Link key={article.id} href={getArticleHref(lang, article)} className="home-spotlight__support-item">
                  <strong>{article.title}</strong>
                  <small>
                    {formatDate(lang, article.publishedAt)} · {article.sourceName}
                  </small>
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <section className="home-section home-section--editorial">
        <div className="shell home-screen section-block section-block--editorial">
          <div className="home-screen__heading">
            <div>
              <p className="section-kicker">{dict.home.taxonomy}</p>
              <h2>{dict.sections.taxonomy}</h2>
            </div>
          </div>
          <div className="editorial-columns">
            {latestByCategory.map((group) => {
              const leadItem = group.items[0];
              const tailItems = group.items.slice(1, 4);
              const columnCover = getCoverSurface(leadItem?.coverImage);

              return (
                <article key={group.category} className="editorial-column">
                  <div
                    className={`editorial-column__visual editorial-column__visual--photo ${columnCover.className}`}
                    style={columnCover.style}
                    aria-hidden="true"
                  >
                    <div className="editorial-column__visual-mask" />
                    <span className={`category-pill category-pill--${group.category}`}>
                      {categoryLabels[lang][group.category]}
                    </span>
                  </div>
                  <div className="editorial-column__inner">
                    <div className="editorial-column__header">
                      <h3>{categoryLabels[lang][group.category]}</h3>
                      <Link href={withLocale(lang, `/news?category=${group.category}`)} className="text-link text-link--muted">
                        {dict.cards.allNews}
                      </Link>
                    </div>
                    {leadItem ? (
                      <Link href={getArticleHref(lang, leadItem)} className="editorial-column__lead">
                        <strong>{leadItem.title}</strong>
                        <p>{leadItem.summary}</p>
                      </Link>
                    ) : null}
                    <div className="editorial-column__list">
                      {tailItems.map((article) => (
                        <Link key={article.id} href={getArticleHref(lang, article)} className="editorial-column__item">
                          <strong>{article.title}</strong>
                          <small>{formatDate(lang, article.publishedAt)}</small>
                        </Link>
                      ))}
                    </div>
                    <Link href={withLocale(lang, `/news?category=${group.category}`)} className="editorial-column__more">
                      {moreLabel}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section id="analytics" className="home-section home-section--contrast">
        <div className="shell home-screen home-screen--analytics">
          <div className="home-screen__heading home-screen__heading--light">
            <div>
              <p className="section-kicker">{dict.home.analytics}</p>
              <h2>{dict.sections.analytics}</h2>
            </div>
            <span>{lang === "zh" ? "词云 · 产业链 · 地图 · 知识图谱" : "Cloud · Chain · Map · Graph"}</span>
          </div>
          <div className="analytics-grid analytics-grid--quad">
            <div className="card-panel analytics-panel analytics-panel--heroic">
              <div className="section-heading-row">
                <div>
                  <p className="section-kicker">{dict.home.analytics}</p>
                  <h2>{dict.pageIntro.cloudTitle}</h2>
                </div>
                <Link href={withLocale(lang, "/word-cloud")} className="text-link text-link--light">
                  {dict.cards.allCloud}
                </Link>
              </div>
              <WordCloud locale={lang} items={wordCloud} variant="dark" mode="preview" maxItems={14} />
            </div>
            <div className="card-panel analytics-panel analytics-panel--heroic analytics-panel--chain">
              <div className="section-heading-row">
                <div>
                  <p className="section-kicker">{dict.home.analytics}</p>
                  <h2>{dict.pageIntro.industryChainTitle}</h2>
                </div>
                <Link href={withLocale(lang, "/industry-chain")} className="text-link text-link--light">
                  {dict.cards.allIndustryChain}
                </Link>
              </div>
              <p className="panel-note panel-note--light">{dict.pageIntro.industryChainSummary}</p>
              <IndustryChainPreview locale={lang} data={industryChainPreview} />
            </div>
            <div className="card-panel analytics-panel analytics-panel--heroic analytics-panel--map">
              <div className="section-heading-row">
                <div>
                  <p className="section-kicker">{dict.home.analytics}</p>
                  <h2>{dict.pageIntro.mapTitle}</h2>
                </div>
                <Link href={withLocale(lang, "/map")} className="text-link text-link--light">
                  {dict.cards.allMap}
                </Link>
              </div>
              <p className="panel-note panel-note--light">{dict.pageIntro.mapSummary}</p>
              <MapPreview locale={lang} dataset={mapDataset} />
            </div>
            <div className="card-panel analytics-panel analytics-panel--heroic">
              <div className="section-heading-row">
                <div>
                  <p className="section-kicker">{dict.home.analytics}</p>
                  <h2>{dict.pageIntro.graphTitle}</h2>
                </div>
                <Link href={withLocale(lang, "/knowledge-graph")} className="text-link text-link--light">
                  {dict.cards.allGraph}
                </Link>
              </div>
              <p className="panel-note panel-note--light">{dict.graph.selectPrompt}</p>
              <div className="insight-list insight-list--light">
                {graphPreview.entities.map((entity) => (
                  <div key={entity.id} className="insight-item insight-item--light">
                    <strong>{entity.name}</strong>
                    <span>{entity.relatedArticleIds.length} articles</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="home-section home-section--tail">
        <div className="shell home-screen trust-grid">
          <div className="card-panel trust-panel">
            <p className="section-kicker">{dict.home.trust}</p>
            <h2>{dict.sources.whitelistTitle}</h2>
            <p className="panel-note">{dict.sources.trustRule}</p>
            <div className="source-pill-grid">
              {highlightedSources.map((source) => (
                <span key={source.id} className="source-chip">
                  {source.name}
                </span>
              ))}
            </div>
            <Link href={withLocale(lang, "/sources")} className="text-link">
              {dict.cards.allSources}
            </Link>
          </div>
          <div className="card-panel project-panel">
            <p className="section-kicker">{dict.home.method}</p>
            <h2>{dict.pageIntro.aboutTitle}</h2>
            <div className="project-points">
              <div>
                <strong>{dict.about.audienceTitle}</strong>
                <p>{dict.about.audienceBody}</p>
              </div>
              <div>
                <strong>{dict.about.pipelineTitle}</strong>
                <p>{dict.about.pipelineBody}</p>
              </div>
              <div>
                <strong>{dict.about.v1Title}</strong>
                <p>{dict.about.v1Body}</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
