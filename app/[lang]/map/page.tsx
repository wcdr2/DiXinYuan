import { notFound } from "next/navigation";
import { AtlasExplorer } from "@/components/map-atlas/explorer";
import { isLocale } from "@/lib/data";
import { getMapAtlas } from "@/lib/map-atlas-runtime";
import "./atlas.css";

export const dynamic = "force-dynamic";

export default async function MapPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const snapshot = await getMapAtlas().catch(() => null);
  return <AtlasExplorer locale={lang} initial={snapshot} />;
}
