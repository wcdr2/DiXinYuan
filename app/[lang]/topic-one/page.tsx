import { notFound } from "next/navigation";
import { TopicOneMap } from "@/components/topic-one-map";
import { isLocale } from "@/lib/data";

interface TopicOnePageProps {
  params: Promise<{ lang: string }>;
}

export default async function TopicOnePage({ params }: TopicOnePageProps) {
  const { lang } = await params;

  if (!isLocale(lang)) {
    notFound();
  }

  return <TopicOneMap locale={lang} />;
}
