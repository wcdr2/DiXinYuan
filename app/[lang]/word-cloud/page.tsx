import { notFound } from "next/navigation";
import { WordChronicle } from "@/components/word-chronicle";
import { getRuntimeChronicle } from "@/lib/backend-data";
import { isLocale } from "@/lib/data";
import { windowDays } from "@/lib/word-chronicle";
import "./word-cloud.css";

export const dynamic = "force-dynamic";

export default async function WordCloudPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ days?: string | string[] }>;
}) {
  const [{ lang }, search] = await Promise.all([params, searchParams]);
  if (!isLocale(lang)) notFound();
  const days = windowDays(Array.isArray(search.days) ? search.days[0] : search.days);
  return <WordChronicle dataset={await getRuntimeChronicle(days)} locale={lang} />;
}
