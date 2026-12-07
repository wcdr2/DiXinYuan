import Link from "next/link";
import { notFound } from "next/navigation";
import { DateFilter, SourcePicker } from "@/components/news-filter-panel";
import { NewsArchiveRow } from "@/components/news-archive-row";
import { getRuntimeArticlePage, getRuntimeSources } from "@/lib/backend-data";
import { getMapDataset, isLocale, type ArticleFilters } from "@/lib/data";
import { newsDate, newsHref, newsParams, parseNewsFilters } from "@/lib/news-archive";
import { dateInTaipei, keywordIdentity } from "@/lib/news-insights";
import { categoryLabels, getDictionary } from "@/lib/site";
import type { Article } from "@/lib/types";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ lang: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function NewsPage({ params, searchParams }: Props) {
  const [{ lang }, raw] = await Promise.all([params, searchParams]);
  if (!isLocale(lang)) notFound();
  const zh = lang === "zh";
  const dict = getDictionary(lang);
  const filters = parseNewsFilters(raw);
  const [result, sources] = await Promise.all([getRuntimeArticlePage(filters, true), getRuntimeSources()]);
  const regions = getMapDataset().regions;
  const names = [...new Set(sources.map(s => s.name))].sort((a, b) => a.localeCompare(b, "zh-CN"));
  const base = newsHref(lang);
  const current = newsHref(lang, filters, { page: result.page });
  const change = (overrides: Partial<ArticleFilters>) => newsHref(lang, filters, { page: 1, ...overrides });
  const groups = new Map<string, Article[]>();
  for (const article of result.content) {
    const day = dateInTaipei(article.publishedAt);
    const group = groups.get(day);
    if (group) group.push(article);
    else groups.set(day, [article]);
  }
  const labels: Partial<Record<keyof ArticleFilters, string | undefined>> = {
    query: filters.query, keyword: filters.keyword && keywordIdentity(filters.keyword).label,
    category: filters.category && filters.category !== "all" ? categoryLabels[lang][filters.category] : undefined,
    source: filters.source, region: regions.find(r => r.id === filters.region)?.[zh ? "name" : "nameEn"] ?? filters.region,
    guangxi: zh ? "仅看广西" : "Guangxi only", language: filters.language === "zh" ? "中文" : "English",
    from: (zh ? "从 " : "From ") + filters.from, to: (zh ? "至 " : "To ") + filters.to,
  };
  const chips = Object.keys(labels).filter(k => newsParams(filters).has(k)) as (keyof ArticleFilters)[];
  const pageNumbers = [...new Set([1, result.page - 1, result.page, result.page + 1, result.totalPages])]
    .filter(n => n > 0 && n <= result.totalPages).sort((a, b) => a-b);
  const firstRow = (result.page - 1) * result.pageSize + 1;
  const total = result.totalElements.toLocaleString(zh ? "zh-CN" : "en-GB");
  return <>
    <header className="nr-banner">
      <div className="nr-wrap"><h1>{zh ? "新闻资料库" : "News archive"}</h1>
        <form className="nr-search" role="search" action={base} key={current}>
          {[...newsParams({ ...filters, query: undefined, page: 1 })].map(([key, value]) => <input key={key} type="hidden" name={key} value={value} />)}
          <span className="nr-search-icon" aria-hidden="true" />
          <input type="search" name="query" defaultValue={filters.query} aria-label={dict.filters.query}
            placeholder={zh ? "搜索标题、机构或主题" : "Search titles, sources or topics"} />
          <button>{dict.search.button}</button>
        </form>
      </div>
    </header>
    <div className="nr-toolbar"><div className="nr-wrap nr-tools">
      <nav aria-label={dict.filters.category} className="nr-tabs">
        {(["all","policy","technology","enterprise"] as const).map(cat => <Link key={cat} href={change({ category: cat })}
          aria-current={cat === filters.category ? "page" : undefined}>{cat === "all" ? (zh ? "全部新闻" : "All news") : categoryLabels[lang][cat]}</Link>)}
      </nav>
      <div className="nr-quick"><Link className="nr-toggle" href={change({ guangxi: filters.guangxi === "only" ? "all" : "only" })}
        role="switch" aria-checked={filters.guangxi === "only"}>{dict.filters.guangxiOnly}<span aria-hidden="true" /></Link>
        <details className="nr-sort"><summary>{filters.sort === "oldest" ? dict.filters.oldest : dict.filters.latest}</summary>
          <div><Link href={change({ sort: "latest" })}>{dict.filters.latest}</Link><Link href={change({ sort: "oldest" })}>{dict.filters.oldest}</Link></div>
        </details>
      </div>
    </div></div>
    <div className="nr-wrap nr-grid">
      <section className="nr-feed" aria-label={zh ? "新闻结果" : "News results"}>
        {chips.length > 0 && <nav className="nr-chips" aria-label={zh ? "已选筛选条件" : "Active filters"}>
          {chips.map(key => <Link key={key} href={change({ [key]: undefined })} aria-label={(zh ? "移除 " : "Remove ") + labels[key]}>{labels[key]} ×</Link>)}
        </nav>}
        {filters.from && filters.to && filters.from > filters.to && <p role="alert">{zh ? "开始日期不能晚于结束日期。" : "Start date must precede the end date."}</p>}
        {[...groups].map(([day, articles], i) => <section key={day} className="nr-day">
          <header><h2 className="nr-figures"><time dateTime={day}>{newsDate(lang, articles[0].publishedAt, false)}</time><small>{day.slice(0,4)}</small></h2>
            {i === 0 && <span className="nr-count nr-figures">{zh ? `${total} 条新闻 · 第 ${result.page} / ${result.totalPages} 页` : `${total} articles · Page ${result.page} / ${result.totalPages}`}</span>}
          </header>
          {articles.map(article => <NewsArchiveRow key={article.id} article={article} locale={lang} filters={filters} returnTo={current} />)}
        </section>)}
        {!result.content.length && <div className="nr-empty"><h2>{zh ? "没有找到匹配的新闻" : "No matching stories"}</h2>
          <p>{zh ? "可以移除上方的某个条件，或扩大日期范围。" : "Remove a filter or widen the date range."}</p><Link href={base}>{dict.filters.reset} ↗</Link></div>}
        {result.content.length > 0 && <footer className="nr-paging nr-figures">
          <span>{zh ? `显示 ${firstRow}–${firstRow + result.content.length - 1} 条` : `Showing ${firstRow}–${firstRow + result.content.length - 1}`}</span>
          <nav aria-label={zh ? "新闻分页" : "News pagination"}>
            {result.hasPrevious && <Link href={change({ page: result.page-1 })}>{zh ? "上一页" : "Previous"}</Link>}
            {pageNumbers.map((page,i) => <span key={page}>{i > 0 && page - pageNumbers[i-1] > 1 && " … "}
              <Link href={change({ page })} aria-current={page === result.page ? "page" : undefined}>{page}</Link></span>)}
            {result.hasNext && <Link href={change({ page: result.page+1 })}>{zh ? "下一页" : "Next"}</Link>}
          </nav>
          <nav aria-label={zh ? "每页条数" : "Page size"}>{zh ? "每页" : "Per page"} {[12,24,60].map(size => <Link key={size} href={change({ pageSize: size })} aria-current={size === result.pageSize ? "true" : undefined}>{size}</Link>)}</nav>
        </footer>}
      </section>
      <aside className="nr-filters">
        <h2 className="nr-section-title">{zh ? "精确筛选" : "Refine results"}</h2>
        <form action={base} key={current}>
          {[...newsParams({ query: filters.query, keyword: filters.keyword, category: filters.category, guangxi: filters.guangxi, sort: filters.sort, pageSize: filters.pageSize })]
            .map(([key,value]) => <input key={key} type="hidden" name={key} value={value} />)}
          <SourcePicker locale={lang} names={names} value={filters.source === "all" ? "" : filters.source || ""} />
          <DateFilter locale={lang} from={filters.from} to={filters.to} today={dateInTaipei(new Date())} />
          <label className="nr-field"><span>{dict.filters.region}</span><select name="region" defaultValue={filters.region}>
            <option value="all">{zh ? "全部区域" : "All regions"}</option>{regions.map(r => <option key={r.id} value={r.id}>{zh ? r.name : r.nameEn}</option>)}</select></label>
          <label className="nr-field"><span>{zh ? "新闻语言" : "Article language"}</span><select name="language" defaultValue={filters.language}>
            <option value="all">{zh ? "全部语言" : "All languages"}</option><option value="zh">中文</option><option value="en">English</option></select></label>
          <div className="nr-apply"><button>{dict.filters.submit}</button><Link href={base}>{dict.filters.reset}</Link></div>
        </form>
      </aside>
    </div>
  </>;
}
