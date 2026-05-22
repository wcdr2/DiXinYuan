import { notFound } from "next/navigation";
import { TopicOneMapLoader } from "@/components/topic-one-map-loader";
import { isLocale } from "@/lib/data";

interface TopicOnePageProps {
  params: Promise<{ lang: string }>;
}

export default async function TopicOnePage({ params }: TopicOnePageProps) {
  const { lang } = await params;

  if (!isLocale(lang)) {
    notFound();
  }

  return <TopicOneMapLoader locale={lang} />;
}
