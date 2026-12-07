import Link from "next/link";
import { notFound } from "next/navigation";
import { HomeCategoryArt } from "@/components/home-atlas";
import { HomeLandscapeHero } from "@/components/home-landscape-hero";
import { IndustryChainPreview } from "@/components/industry-chain-preview";
import { getRuntimeArticles, getRuntimeGraphDataset, getRuntimeIndustryChainPreviewData, getRuntimeMapDataset, getRuntimeSources } from "@/lib/backend-data";
import { buildWordCloud, homeStorySignal, selectHomeGraphEvidence, selectHomeStories, wordNewsHref } from "@/lib/news-insights";
import { isLocale } from "@/lib/data";
import { categoryLabels, getArticleHref } from "@/lib/site";
import type { Article, Locale } from "@/lib/types";
import "../home.css";

export const dynamic = "force-dynamic";

function dateLabel(lang: Locale, value: string) {
  return new Intl.DateTimeFormat(lang === "zh" ? "zh-CN" : "en-GB", {timeZone:"Asia/Taipei",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(value));
}
function ArticleMeta({ article, lang }: { article: Article; lang: Locale }) {
  return <div className="observatory-meta"><time dateTime={article.publishedAt}>{dateLabel(lang,article.publishedAt)}</time><span>{article.sourceName}</span></div>;
}

export default async function HomePage({ params }: { params: Promise<{lang: string}> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const zh = lang === "zh";
  const [articles, graph, chain, map, sources] = await Promise.all([
    getRuntimeArticles(), getRuntimeGraphDataset(), getRuntimeIndustryChainPreviewData(), getRuntimeMapDataset(), getRuntimeSources(),
  ]);
  const now = new Date();
  const stories = selectHomeStories(articles, now);
  const cloud = buildWordCloud(articles, 30, now);
  const words = cloud.groups[0].items.slice(0, 12);
  const evidence = selectHomeGraphEvidence(graph, articles);
  const lead = stories.featured[0];
  const activeSources = sources.filter(source => source.isActive);
  return <div className="page-stack--home home-observatory" lang={lang}>
    <HomeLandscapeHero
      locale={lang}
      articleCount={articles.length}
      guangxiCount={articles.filter(article => article.isGuangxiRelated).length}
      entityCount={graph.entities.length}
      sourceCount={activeSources.length}
    />

    <section className="observatory-section observatory-shell" aria-labelledby="home-focus">
      <div className="observatory-heading"><div><p className="observatory-eyebrow">01 / INDUSTRY SIGNALS</p><h2 id="home-focus">{zh ? "产业焦点" : "Industry in focus"}</h2></div><div className="observatory-heading__side"><p>{zh ? "近30天 · 综合产业相关性、广西关联与时效选取" : "Past 30 days · industry relevance, Guangxi links and recency"}</p><Link href={`/${lang}/news`}>{zh ? "浏览全部新闻" : "All news"} ↗</Link></div></div>
      <div className="observatory-news-grid">
        <div>
          {lead ? <article className={`observatory-lead observatory-lead--${lead.category}`}>
            <HomeCategoryArt category={lead.category}/>
            <div className="observatory-lead__top"><span>{categoryLabels[lang][lead.category]}</span><span>{lead.isGuangxiRelated ? (zh ? "广西相关" : "Guangxi") : homeStorySignal(lead).impact ? (zh ? "产业动向" : "Industry signal") : (zh ? "技术与应用" : "Technology & applications")}</span></div>
            <div className="observatory-lead__body"><h3><Link href={getArticleHref(lang,lead)}>{lead.title}</Link></h3><p>{lead.summary}</p></div>
            <div className="observatory-lead__bottom"><ArticleMeta article={lead} lang={lang}/><Link className="observatory-round-link" href={getArticleHref(lang,lead)} aria-label={zh ? "阅读焦点新闻" : "Read featured news"}>↗</Link></div>
          </article> : <div className="observatory-empty">{zh ? "近30天暂无适合展示的产业焦点，可进入新闻资料查看全部报道。" : "No qualifying industry focus in the past 30 days. Browse the news archive."}</div>}
          <div className="observatory-support">{stories.featured.slice(1).map((article,i) => <article key={article.id}><span className="observatory-index">0{i+2}</span><div><span className="observatory-label">{categoryLabels[lang][article.category]}{article.isGuangxiRelated ? (zh ? " / 广西" : " / Guangxi") : ""}</span><h3><Link href={getArticleHref(lang,article)}>{article.title}</Link></h3><ArticleMeta article={article} lang={lang}/></div></article>)}</div>
        </div>
        <aside className="observatory-feed"><div className="observatory-feed__heading"><h3>{zh ? "更多最新动态" : "More recent news"}</h3><span>NEWS FEED</span></div>
          {stories.latest.length ? stories.latest.map((article,i) => <article key={article.id}><span className="observatory-index">{String(i+1).padStart(2,"0")}</span><div><ArticleMeta article={article} lang={lang}/><h4><Link href={getArticleHref(lang,article)}>{article.title}</Link></h4></div></article>) : <p className="observatory-empty">{zh ? "近30天暂无更多动态" : "No further news in the past 30 days"}</p>}
          <Link className="observatory-feed__all" href={`/${lang}/news?sort=latest`}>{zh ? "进入新闻资料库" : "Explore the archive"}<span>→</span></Link>
        </aside>
      </div>
    </section>

    <section className="observatory-section observatory-shell" aria-labelledby="home-topics">
      <div className="observatory-heading"><div><p className="observatory-eyebrow">02 / SECTOR WATCH</p><h2 id="home-topics">{zh ? "从三个维度，读懂产业" : "Three perspectives on industry"}</h2></div><p className="observatory-period">{stories.from} — {stories.to}<br/>{zh ? "近30天 · 按发布时间 · UTC+8" : "Past 30 days · publication date · UTC+8"}</p></div>
      <div className="observatory-columns">{stories.categories.map((group,index) => <article key={group.category} className={`observatory-column observatory-column--${group.category}`}>
        <Link className="observatory-column__visual" href={`/${lang}/news?category=${group.category}&from=${stories.from}&to=${stories.to}`}><HomeCategoryArt category={group.category}/><span>0{index+1}</span><h3>{categoryLabels[lang][group.category]} <span>↗</span></h3><small>{zh ? `近30天可展示 ${group.recentCount} 篇` : `${group.recentCount} eligible stories in 30 days`}</small></Link>
        <div className="observatory-column__stories">{group.items.map((article,i) => <article key={article.id}><ArticleMeta article={article} lang={lang}/><h4><Link href={getArticleHref(lang,article)}>{article.title}</Link></h4>{i === 0 && <p>{article.summary}</p>}</article>)}
        {group.items.length < 4 && <p className="observatory-sparse">{group.items.length ? (zh ? "本栏展示近期精选；完整报道可进入栏目查看。" : "Selected recent coverage; open the category for all stories.") : group.recentCount ? (zh ? "近期报道已在上方展示，点击栏目查看完整列表。" : "Recent coverage is shown above. Open the category for the full list.") : (zh ? "近30天暂无可展示内容，可查看历史报道。" : "No eligible recent stories. Browse earlier coverage.")}</p>}</div>
        <Link className="observatory-column__footer" href={`/${lang}/news?category=${group.category}`}>{zh ? "查看栏目全部报道" : "Browse all coverage"}<span>→</span></Link>
      </article>)}</div>
    </section>

    <section className="observatory-analysis" aria-labelledby="home-analysis"><div className="observatory-shell">
      <div className="observatory-heading"><div><p className="observatory-eyebrow">03 / CONNECT THE SIGNALS</p><h2 id="home-analysis">{zh ? "让信息关联，让洞察发生" : "Connect information. Discover perspective."}</h2></div><p>{zh ? "从关键词到产业链，从城市到知识网络" : "From keywords and value chains to cities and knowledge"}</p></div>
      <div className="observatory-analysis-grid">
        <article className="observatory-analysis-card observatory-cloud"><div className="observatory-card-heading"><div><span>01 / TOPICS</span><h3>{zh ? "产业词云" : "Industry topics"}</h3></div><Link href={`/${lang}/word-cloud`}>{zh ? "探索词云" : "Explore"} ↗</Link></div>
          <p className="observatory-card-note">{cloud.from} — {cloud.to} · {cloud.sampleCount} {zh ? "篇新闻 · 近30天" : "articles · past 30 days"}</p>
          <div className="observatory-word-field" aria-label={zh ? "近30天产业关键词" : "Industry keywords over 30 days"}>{words.map((word,i) => <Link className={`observatory-word observatory-word--${i < 1 ? "lead" : i < 4 ? "strong" : "normal"}`} key={word.keywordId} href={wordNewsHref(lang,word)} aria-label={`${word.term}, ${word.articleCount} ${zh ? "篇相关文章" : "related articles"}`}><span>{word.term}</span><small>{word.articleCount}</small></Link>)}{!words.length && <p>{zh ? "近30天暂无关键词样本" : "No recent keyword samples"}</p>}</div>
          <p className="observatory-card-foot">{zh ? "按关联文章数排序 · 点击查看同范围新闻" : "Ranked by article count · select to view matching news"}</p>
        </article>
        <article className="observatory-analysis-card observatory-chain"><div className="observatory-card-heading"><div><span>02 / VALUE CHAIN</span><h3>{zh ? "产业链趋势研判" : "Value chain outlook"}</h3></div><Link href={`/${lang}/industry-chain`}>{zh ? "进入研判" : "Explore"} ↗</Link></div><p className="observatory-card-note">{zh ? "连接基础支撑、平台服务与场景应用" : "Connecting infrastructure, platforms and applications"}</p><IndustryChainPreview locale={lang} data={chain}/><p className="observatory-card-foot">{zh ? "产业链数据视图 · 指标口径与证据见详情" : "Value chain view · methodology and evidence in detail"}</p></article>
        <article className="observatory-analysis-card observatory-map"><div className="observatory-card-heading"><div><span>03 / SPATIAL VIEW</span><h3>{zh ? "广西城市观察" : "Guangxi city explorer"}</h3></div><Link href={`/${lang}/map`}>{zh ? "打开地图" : "Open map"} ↗</Link></div><p className="observatory-card-note">{zh ? "从城市出发，查阅地区新闻与产业专题" : "Explore regional reporting and industry themes by city"}</p><div className="observatory-city-links">{map.regions.map((region,i) => <Link key={region.id} href={`/${lang}/map?region=${region.id}`}><span>{String(i+1).padStart(2,"0")}</span>{zh ? region.name : region.nameEn}<span>↗</span></Link>)}</div><p className="observatory-card-foot">{zh ? "14个设区市 · 城市专题入口" : "14 prefecture-level cities · regional views"}</p></article>
        <article className="observatory-analysis-card observatory-graph"><div className="observatory-card-heading"><div><span>04 / KNOWLEDGE NETWORK</span><h3>{zh ? "有新闻证据的知识关联" : "Knowledge backed by news"}</h3></div><Link href={`/${lang}/knowledge-graph`}>{zh ? "查看图谱" : "Open graph"} ↗</Link></div><p className="observatory-card-note">{zh ? "按当前可访问的关联新闻数排序，展开追溯报道" : "Ranked by available linked articles; expand to trace reporting"}</p>
          <div className="observatory-evidence">{evidence.map(({entity,evidence:items,region}) => <details key={entity.id}><summary><span className="observatory-entity-dot"/><strong>{entity.name}</strong><span>{items.length} {zh ? "篇" : "articles"}</span><span className="observatory-expand">＋</span></summary><div className="observatory-evidence__body"><p>{entity.intro}</p>{items.slice(0,3).map(article => <Link key={article.id} href={getArticleHref(lang,article)}>{article.title} ↗</Link>)}{items.length > 3 && <small>{zh ? `显示前3篇，共${items.length}篇关联报道` : `Showing 3 of ${items.length} linked articles`}</small>}{region && <Link className="observatory-region-link" href={`/${lang}/knowledge-graph?region=${region}`}>{zh ? "进入所在城市图谱" : "Explore this city’s graph"} →</Link>}</div></details>)}{!evidence.length && <div className="observatory-evidence-empty"><div aria-hidden="true">◎ — ◇ — ◎</div><h4>{zh ? "知识网络，等待更多新闻证据" : "A network awaiting further news evidence"}</h4><p>{zh ? "现有图谱中的历史新闻关联暂未匹配当前新闻资料。可先浏览城市图谱与研究来源。" : "Historical links do not currently match the news archive. Explore the city graph and research sources."}</p></div>}</div>
          <p className="observatory-card-foot">{zh ? "仅计入当前可访问的关联报道" : "Only available linked articles count as evidence"}</p>
        </article>
      </div>
    </div></section>
    <section className="observatory-trust observatory-shell"><div><p className="observatory-eyebrow">BUILT ON PUBLIC SOURCES</p><h2>{zh ? "每一条信息，都有迹可循" : "Every story has a source"}</h2><p>{zh ? "汇集政府、行业组织、研究机构与企业公开报道，保留原始出处，让产业观察有据可依。" : "Public reporting from government, industry, research and business, with original sources preserved."}</p><Link href={`/${lang}/sources`}>{zh ? "了解来源与方法" : "Sources and methodology"} ↗</Link></div><div className="observatory-source-list">{activeSources.slice(0,6).map(source => <span key={source.id}>{source.name}</span>)}</div></section>
  </div>;
}
