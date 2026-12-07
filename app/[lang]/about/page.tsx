import { notFound } from "next/navigation";
import { preload } from "react-dom";
import { AboutNavigation } from "@/components/project-about/navigation";
import { AboutTerrain } from "@/components/project-about/terrain";
import { AboutMetrics } from "@/components/project-about/metrics";
import { AboutAudience, AboutProcess } from "@/components/project-about/research";
import { AboutIcon } from "@/components/project-about/icon";
import { portals } from "@/components/project-about/content";
import { getProjectOverview } from "@/lib/project-overview";
import { withLocale } from "@/lib/site";
import { isLocale } from "@/lib/data";
import "./about.css";

type AboutPageProps = { params: Promise<{ lang: string }> };
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: AboutPageProps) {
  const { lang } = await params;
  return { title: lang === "en" ? "About · Guangxi Geospatial Industry Research" : "项目介绍 · 广西地球信息产业发展研究" };
}

export default async function AboutPage({ params }: AboutPageProps) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const zh = lang === "zh";
  const t = (chinese: string, english: string) => zh ? chinese : english;
  const route = (path: string) => withLocale(lang, path);
  preload("/imagery/project-about/guangxi-relief.webp", { as: "image", fetchPriority: "high" });
  const overview = await getProjectOverview();
  const title = t("广西地球信息产业发展研究", "Guangxi Geospatial Industry Research");
  const brand = <a className="brand" href={route("/")}><span className="wordmark" aria-hidden="true">GX<span>GEO</span></span><b>{title}</b></a>;

  return <div className="project-about" id="top" lang={zh ? "zh-CN" : "en"}>
    <a className="skip" href="#about-cover">{t("跳至正文", "Skip to content")}</a>
    <AboutNavigation locale={lang}>{brand}</AboutNavigation>
    <section className="cover" id="about-cover" aria-labelledby="about-headline">
      <AboutTerrain locale={lang}>
        <div className="copy">
          <div className="folio">PROJECT <i>/</i> GXGEO</div>
          <p className="sectname">{t("项目介绍", "About the project")}</p>
          <h1 id="about-headline"><span>{t("以空间为视角", "A spatial lens on")}</span><span>{t("读懂广西产业", "Guangxi’s industry")}</span></h1>
          <h2>{title}</h2>
          <p className="deck">{t("聚合公开信息，连接新闻、词云、产业链、地图与知识图谱，构建面向公众的研究与传播入口。",
            "Explore Guangxi through public reporting, industry chains, thematic maps and a research knowledge graph.")}</p>
          <div className="about-actions">
            <a className="btn primary" href="#purpose">{t("开始探索", "Start exploring")} <b aria-hidden="true">↗</b></a>
            <a className="btn ghost" href={route("/sources")}>{t("了解数据来源", "Explore sources")} <b aria-hidden="true">↗</b></a>
          </div>
          <div className="traits"><span>{t("公开信息整合", "Public information")}</span><span>{t("可视分析", "Visual analysis")}</span><span>{t("双语展示", "Bilingual access")}</span></div>
        </div>
      </AboutTerrain>
      <AboutMetrics locale={lang} initial={overview} />
    </section>
    <section className="chapter purpose" id="purpose">
      <div className="wrap purpose-grid">
        <div className="purpose-copy">
          <p className="over"><em>01</em> / OUR PURPOSE</p>
          <h2>{t("连接信息，", "Connect information.")}<br />{t("建立研究视角", "Build a research perspective.")}</h2>
          <div className="rule" />
          <p className="bodycopy">{t("聚焦广西地球信息产业，将公开信息整合、可视分析与双语展示连接起来，为公众提供清晰、可探索的研究入口。",
            "Follow how public information connects across places, organizations and sectors. Six research views lead back to the sources.")}</p>
        </div>
        <div className="portal-grid">{portals.map(p => <a className="portal" key={p.path} href={route(p.path)}>
          <AboutIcon name={p.icon} /><div><strong>{p.title[lang]}</strong><small>{p.summary[lang]}</small></div>
          <span className="arrow" aria-hidden="true">↗</span>
          <img className="card-art" alt="" width="400" height="168" loading="lazy"
            src={"/imagery/project-about/" + (p.icon === "source" ? "layers" : p.icon) + ".webp"} />
        </a>)}</div>
      </div>
    </section>
    <section className="chapter audience" id="audience"><div className="wrap">
      <p className="over"><em>02</em> / WHO IT SERVES</p><h2>{t("面向公众，也服务专业观察", "For the public and the research community")}</h2>
      <AboutAudience locale={lang} />
    </div></section>
    <section className="chapter process" id="process"><div className="wrap">
      <p className="over"><em>03</em> / HOW IT WORKS</p><h2>{t("从公开信息，到可探索的研究内容", "From public records to research views")}</h2>
      <AboutProcess locale={lang} />
    </div></section>
    <section className="version"><div className="wrap">
      <p className="over">CURRENT VERSION / <em>V1</em></p><h2>{t("先把可信内容与分析视图做好", "Reliable content and clear analysis")}</h2>
      <p>{t("首版聚焦公开资料、原文追溯与产业分析视图。", "Explore structured reporting, regional evidence and the relationships behind it.")}</p>
      <p className="muted">{t("首版范围限于公开研究门户，后台、评论、用户体系与全文机器翻译暂未纳入。",
        "This edition covers the public research portal. Accounts, comments, an admin console and full-text machine translation are outside the V1 scope.")}</p>
      <a className="btn primary" href={route("/")}>{t("进入研究门户", "Enter the portal")} ↗</a>
    </div></section>
    <footer><div className="wrap foot">{brand}
      <span className="footline">{t("公开信息整合 · 可视分析 · 双语展示", "Public information · Visual analysis · Bilingual access")}</span>
      <div><a href="#top">{t("项目介绍", "About")}</a><a href={route("/sources")}>{t("来源说明", "Sources")}</a><a href="#top">{t("返回顶部 ↑", "Back to top ↑")}</a></div>
    </div></footer>
  </div>;
}
