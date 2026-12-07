import { notFound } from "next/navigation";
import { AssistantStudio } from "@/components/assistant/studio";
import { isLocale } from "@/lib/data";
import "./studio.css";

export async function generateMetadata({ params }: {params: Promise<{lang: string}>}) {
  const {lang} = await params;
  return {title: lang === "en" ? "GXGEO AI · On-site research assistant" : "GXGEO AI · 站内问答助手"};
}
export default async function AssistantPage({ params }: {params: Promise<{lang: string}>}) {
  const {lang} = await params;
  if (!isLocale(lang)) notFound();
  return <AssistantStudio key={lang} locale={lang} />;
}
