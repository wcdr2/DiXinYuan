"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { localeLabels } from "@/lib/site";
import type { Locale } from "@/lib/types";

function LanguageLinks({ locale, pathname, query = "", compact = false }: { locale: Locale; pathname: string; query?: string; compact?: boolean }) {
  return <div className="language-switcher" aria-label="Language switcher">
    {(["zh", "en"] as const).map(target => {
      const params = new URLSearchParams(query);
      const back = params.get("returnTo");
      if (back && /^\/(zh|en)\/(?:news|word-cloud)(?:[?#]|$)/.test(back)) {
        params.set("returnTo", back.replace(/^\/(zh|en)\//, "/" + target + "/"));
      }
      const section = pathname.endsWith("/word-cloud") && params.get("view") === "chronicle" ? "#chronicle" : "";
      const url = pathname.replace(/^\/(zh|en)(?=\/|$)/, "/" + target) + (params.size ? "?" + params : "") + section;
      return <Link key={target} href={url} aria-label={localeLabels[target]} hrefLang={target}
        className={target === locale ? "language-pill is-active" : "language-pill"}>
        {compact && target === "en" ? "EN" : localeLabels[target]}
      </Link>;
    })}
  </div>;
}
function FilteredLanguageLinks({ locale, pathname }: { locale: Locale; pathname: string }) {
  const params = useSearchParams();
  return <LanguageLinks locale={locale} pathname={pathname} query={params.toString()} compact />;
}
export function LanguageSwitcher({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  return /^\/(zh|en)\/(?:news|word-cloud)(?:\/|$)/.test(pathname)
    ? <FilteredLanguageLinks locale={locale} pathname={pathname} />
    : <LanguageLinks locale={locale} pathname={pathname} compact={pathname.replace(/\/$/, "") === "/" + locale} />;
}
