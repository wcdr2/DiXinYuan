import Link from "next/link";
import { HighlightedText } from "@/components/article-card";
import { articleTopics, newsExcerpt, newsHref, newsSources, newsTime } from "@/lib/news-archive";
import { categoryLabels, getArticleHref } from "@/lib/site";
import type { ArticleFilters } from "@/lib/data";
import type { Article, Locale } from "@/lib/types";

export function NewsArchiveRow({ article, locale, filters, returnTo }: {
  article: Article; locale: Locale; filters: ArticleFilters; returnTo: string;
}) {
  const zh = locale === "zh";
  const { original } = newsSources(article);
  const local = article.isGuangxiRelated ? article.regionTags.filter(tag => tag !== "广西" && tag !== "全国" && tag !== "未确定") : [];
  const url = getArticleHref(locale, article) + "?returnTo=" + encodeURIComponent(returnTo);
  return <article className="nr-row">
    <time className="nr-hour nr-figures" dateTime={article.publishedAt}>{newsTime(article.publishedAt)}</time>
    <div className="nr-story">
      <div className="nr-byline">
        <span className={"nr-category nr-" + article.category}>{categoryLabels[locale][article.category]}</span>
        <span>{article.sourceName}</span>
        {article.isGuangxiRelated && <span className="nr-local">{local.length && zh ? "广西 · " + local[0] : zh ? "广西相关" : "Guangxi"}</span>}
      </div>
      <h3 lang={article.language}><Link href={url}><HighlightedText text={article.title} query={filters.query} /></Link></h3>
      <p lang={article.language}><HighlightedText text={newsExcerpt(article.summary)} query={filters.query} /></p>
      <div className="nr-row-foot"><div className="nr-terms">
        {articleTopics(article).slice(0, 3).map(term => <Link key={term.id} href={newsHref(locale, filters, { keyword: term.id, page: 1 })}>{term.label}</Link>)}
      </div>{original && <a className="nr-original" href={original} target="_blank" rel="noopener noreferrer">{zh ? "原文" : "Original"} ↗</a>}</div>
    </div>
  </article>;
}
