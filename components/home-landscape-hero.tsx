import Link from "next/link";
import type { Locale } from "@/lib/types";
import "./home-landscape.css";

interface HomeLandscapeHeroProps {
  locale: Locale;
  articleCount: number;
  guangxiCount: number;
  entityCount: number;
  sourceCount: number;
}

export function HomeLandscapeHero({
  locale, articleCount, guangxiCount, entityCount, sourceCount,
}: HomeLandscapeHeroProps) {
  const zh = locale === "zh";
  const news = `/${locale}/news`;
  const topics = zh ? ["北斗", "遥感", "低空经济", "数字孪生"] : ["BeiDou", "Remote sensing", "Low-altitude economy", "Digital twin"];
  const metrics = [
    { label: zh ? "新闻资料" : "News archive", value: articleCount, href: news },
    { label: zh ? "广西相关" : "Guangxi coverage", value: guangxiCount, href: `${news}?guangxi=only` },
    { label: zh ? "知识网络" : "Knowledge network", value: entityCount, href: `/${locale}/knowledge-graph` },
    { label: zh ? "启用来源" : "Active sources", value: sourceCount, href: `/${locale}/sources` },
  ];
  const numberFormat = new Intl.NumberFormat(zh ? "zh-CN" : "en-US");

  return (
    <section className="landscape-hero" aria-labelledby="landscape-title">
      <div className="landscape-scene">
        <img className="landscape-photo" alt="" width="1962" height="801"
          src="/imagery/guilin-lijiang.webp" fetchPriority="high" />
        <div className="landscape-copy">
          <p className="landscape-kicker" lang="en">GUANGXI GEO-INDUSTRY RESEARCH</p>
          <h1 id="landscape-title">
            <span>{zh ? "广西地球信息" : "Guangxi Geospatial"}</span>
            <span>{zh ? "产业发展研究" : "Industry Research"}</span>
          </h1>
          <p className="landscape-intro">
            {zh ? "从空间数据出发，读懂广西地球信息产业。" : "Explore Guangxi’s geospatial industry through spatial data."}
          </p>
          <form className="landscape-search" action={news} role="search"
            aria-label={zh ? "首页新闻搜索" : "Home news search"}>
            <span className="landscape-lens" aria-hidden="true" />
            <input type="search" name="query" aria-label={zh ? "搜索新闻主题" : "Search news topics"}
              placeholder={zh ? "搜索企业、技术、政策与城市" : "Search companies, technologies, policies or cities"} />
            <button type="submit">{zh ? "探索资讯" : "Search news"} <span aria-hidden="true">↗</span></button>
          </form>
          <div className="landscape-topics">
            {topics.map(topic => <Link key={topic} href={`${news}?query=${encodeURIComponent(topic)}`}>{topic}</Link>)}
          </div>
        </div>
        <div className="landscape-annotation landscape-guilin" aria-hidden="true">
          <span>{zh ? "桂林" : "Guilin"}</span>
        </div>
        <div className="landscape-annotation landscape-river" aria-hidden="true">
          <span>{zh ? "漓江" : "Li River"}</span>
        </div>
        <Link className="landscape-map-link" href={`/${locale}/map`}>
          {zh ? "探索专题地图" : "Explore the map"} <span aria-hidden="true">↗</span>
        </Link>
      </div>
      <div className="landscape-metrics">
        {metrics.map(metric => (
          <Link key={metric.href} href={metric.href}>
            <strong>{numberFormat.format(metric.value)}</strong>
            <span>{metric.label}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
