import { notFound } from "next/navigation";
import { IndustryChainAtlas } from "@/components/industry-chain-atlas";
import { getIndustryChainAnalysis } from "@/lib/industry-chain-runtime";
import { isLocale } from "@/lib/data";
import { getArticleHref } from "@/lib/site";
import { dateInTaipei } from "@/lib/news-insights";
import "./industry-chain.css";

export const dynamic = "force-dynamic";

export default async function IndustryChainPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const { dataset, catalog, revision, status } = await getIndustryChainAnalysis();
  const ids = new Set([
    ...dataset.stages.flatMap((stage) => stage.articleIds),
    ...dataset.evidenceArticles.map((a) => a.id),
  ]);
  const evidence = Object.fromEntries(
    dataset.evidenceArticles.map((a) => [
      a.id,
      {
        title: a.title,
        source: a.sourceName,
        date: dateInTaipei(a.publishedAt),
        href: getArticleHref(lang, a),
        external: false,
      },
    ]),
  );
  for (const a of catalog) {
    if (!ids.has(a.id)) continue;
    const external = /^https?:\/\//i.test(a.originalUrl ?? "");
    evidence[a.id] = {
      title: a.title,
      source: a.sourceName,
      date: dateInTaipei(a.publishedAt),
      href: external ? a.originalUrl : getArticleHref(lang, a),
      external,
    };
  }
  return <IndustryChainAtlas locale={lang} dataset={dataset} evidence={evidence}
    revision={revision} status={status} catalogSize={catalog.length} />;
}
