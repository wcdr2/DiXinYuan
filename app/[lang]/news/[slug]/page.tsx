import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getRuntimeArticleBySlug, getRuntimeRelatedArticles } from "@/lib/backend-data";
import { isLocale } from "@/lib/data";
import { articleTopics, newsDate, newsExcerpt, newsHref, newsSources, newsTime } from "@/lib/news-archive";
import { categoryLabels, getArticleHref } from "@/lib/site";
import type { Article, Locale } from "@/lib/types";

export const dynamic = "force-dynamic";

async function RelatedStories({ article, locale, returnTo }: { article: Article; locale: Locale; returnTo: string }) {
  const related = await getRuntimeRelatedArticles(article);
  const topics = articleTopics(article);
  if (!related.length && !topics.length) return null;
  const zh = locale === "zh";
  return <section className="nr-related">
    <header><h2>{zh ? "相关报道" : "Related reporting"}</h2>
      {topics[0] && <Link href={newsHref(locale, { keyword: topics[0].id })}>{zh ? "更多" : "More"} · {topics[0].label} ↗</Link>}
    </header>
    {related.map(item => {
      const match = articleTopics(item).find(t => topics.some(a => a.id === t.id));
      return <div className="nr-relation" key={item.id}>
        <span>{match ? (zh ? "同主题" : "Topic") + " · " + match.label : (zh ? "共同关联主体" : "Shared entity")}</span>
        <h3><Link href={getArticleHref(locale,item) + "?returnTo=" + encodeURIComponent(returnTo)}>{item.title}</Link></h3>
        <small>{item.sourceName} · <time className="nr-figures" dateTime={item.publishedAt}>{newsDate(locale,item.publishedAt)}</time></small></div>;
    })}
  </section>;
}

export default async function NewsDetailPage({ params, searchParams }: {
  params: Promise<{ lang: string; slug: string }>; searchParams: Promise<{ returnTo?: string | string[] }>;
}) {
  const [{ lang, slug }, search] = await Promise.all([params, searchParams]);
  if (!isLocale(lang)) notFound();
  const article = await getRuntimeArticleBySlug(slug);
  if (!article) notFound();
  const zh = lang === "zh";
  const raw = search.returnTo;
  const back = typeof raw === "string" && /^\/(zh|en)\/(?:news|word-cloud)(?:[?#]|$)/.test(raw) ? raw.replace(/^\/(zh|en)\//, "/" + lang + "/") : newsHref(lang);
  const backLabel = back.startsWith("/" + lang + "/word-cloud")
    ? (zh ? "返回词云" : "Back to word atlas")
    : (zh ? "返回新闻列表" : "Back to news");
  const { original, site, archive } = newsSources(article);
  const domain = (original || site) && new URL(original || site).hostname.replace(/^www\./, "");
  const topics = articleTopics(article);
  return <div className="nr-wrap nr-detail">
    <nav className="nr-back"><Link href={back}>← {backLabel}</Link></nav>
    <div className="nr-detail-grid"><article className="nr-reading">
      <div className="nr-byline"><span className={"nr-category nr-" + article.category}>{categoryLabels[lang][article.category]}</span>
        <time className="nr-figures" dateTime={article.publishedAt}>{newsDate(lang,article.publishedAt)}</time>
        <span>{article.language === "zh" ? "中文" : "English"}</span>
      </div>
      <h1 lang={article.language}>{article.title}</h1>
      <div className="nr-credit"><strong>{article.sourceName}</strong><span className="nr-figures">{zh ? "发布于" : "Published at"} {newsTime(article.publishedAt)} (UTC+8)</span></div>
      <section className="nr-abstract"><h2 className="nr-section-title">{zh ? "新闻摘要" : "News summary"}</h2>
        <p lang={article.language}>{newsExcerpt(article.summary) || (zh ? "请前往原文阅读。" : "Read the original article for details.")}</p></section>
      {topics.length > 0 && <section className="nr-detail-topics"><h2>{zh ? "相关主题" : "Topics"}</h2><div className="nr-chips">
        {topics.map(t => <Link key={t.id} href={newsHref(lang,{keyword:t.id})}>{t.label}</Link>)}</div></section>}
    </article>
    <aside className="nr-detail-aside">
      <section className="nr-evidence"><h2 className="nr-section-title">{zh ? "原文与来源" : "Original reporting"}</h2>
        <p>{zh ? "刊载来源" : "Published by"}</p><strong>{article.sourceName}</strong>
        {domain && <span className="nr-domain">{domain}</span>}
        {original && <a className="nr-read-original" href={original} target="_blank" rel="noopener noreferrer">{zh ? "阅读原文" : "Read original"} <span>↗</span></a>}
        <div className="nr-source-links">{site && <a href={site} target="_blank" rel="noopener noreferrer">{zh ? "来源网站" : "Source website"} ↗</a>}
          {archive && <a href={archive} target="_blank" rel="noopener noreferrer">{zh ? "网页存档" : "Web archive"} ↗</a>}</div>
      </section>
      <section className="nr-facts"><h2>{zh ? "报道信息" : "Article information"}</h2><dl>
        <div><dt>{zh ? "地区标签" : "Region"}</dt><dd>{article.regionTags.join(" · ") || (zh ? "未确定" : "Unspecified")}</dd></div>
        {article.lastSeenAt && <div><dt>{zh ? "最近采集" : "Last collected"}</dt><dd className="nr-figures">{newsDate(lang,article.lastSeenAt)} {newsTime(article.lastSeenAt)}</dd></div>}
        {article.entityIds.length > 0 && <div><dt>{zh ? "关联主体" : "Linked entities"}</dt><dd className="nr-figures">{article.entityIds.length}</dd></div>}
      </dl></section>
    </aside></div>
    <Suspense fallback={null}><RelatedStories article={article} locale={lang} returnTo={back} /></Suspense>
  </div>;
}
