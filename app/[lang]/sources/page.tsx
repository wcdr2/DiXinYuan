import { notFound } from "next/navigation";
import { SourceRegister } from "@/components/source-register/register";
import { isLocale } from "@/lib/data";
import { directoryFilters } from "@/lib/source-register";
import { registerOverview } from "@/lib/source-register-runtime";
import "./sources.css";
import "./files.css";

export const dynamic = "force-dynamic";

export default async function SourcesPage({ params, searchParams }: {
  params: Promise<{ lang:string }>;
  searchParams: Promise<Record<string,string|string[]|undefined>>;
}) {
  const [{lang},raw] = await Promise.all([params,searchParams]);
  if (!isLocale(lang)) notFound();
  const query = new URLSearchParams();
  for (const [key,value] of Object.entries(raw)) if(typeof value==="string") query.set(key,value);
  const filters = directoryFilters(query);
  const overview = await registerOverview(filters);
  return <SourceRegister lang={lang} initial={overview} initialFilters={filters}/>;
}
