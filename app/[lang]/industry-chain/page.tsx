import { notFound } from "next/navigation";
import { IndustryChainAtlas } from "@/components/industry-chain-atlas";
import { getRuntimeIndustryChainDataset } from "@/lib/backend-data";
import { formatDate, isLocale } from "@/lib/data";
import { getDictionary } from "@/lib/site";

interface IndustryChainPageProps {
  params: Promise<{ lang: string }>;
}

export default async function IndustryChainPage({ params }: IndustryChainPageProps) {
  const { lang } = await params;

  if (!isLocale(lang)) {
    notFound();
  }

  const locale = lang;
  const dict = getDictionary(locale);
  const dataset = await getRuntimeIndustryChainDataset();

  return (
    <div className="chain-page chain-page--atlas">
      <div className="chain-page__topbar">
        <div className="shell chain-page__topbar-inner">
          <div>
            <p>{dict.nav.industryChain}</p>
            <span>{locale === "zh" ? "全屏产业链架构、组成与趋势研判" : "Full-screen industry architecture and trend review"}</span>
          </div>
          <time dateTime={dataset.updatedAt}>{formatDate(locale, dataset.updatedAt)}</time>
        </div>
      </div>
      <div className="shell chain-page__atlas-shell">
        <IndustryChainAtlas locale={locale} dataset={dataset} />
      </div>
    </div>
  );
}
