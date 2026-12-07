import Link from "next/link";
import { AIChatWidgetLoader } from "@/components/ai-chat-widget-loader";
import { getDictionary, getSiteNavItems, withLocale } from "@/lib/site";
import type { Locale } from "@/lib/types";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Suspense, type ReactNode } from "react";

interface SiteShellProps {
  locale: Locale;
  children: ReactNode;
}

export function SiteShell({ locale, children }: SiteShellProps) {
  const dict = getDictionary(locale);
  const headerNavItems = getSiteNavItems(locale);
  const internalNavItems = headerNavItems.filter(item => !item.external);

  return (
    <div className="site-frame">
      <header className="site-header">
        <div className="shell header-topline">
          <div className="header-line" aria-hidden="true" />
          <div className="header-utility">
            <LanguageSwitcher locale={locale} />
            <form action={withLocale(locale, "/news")} className="site-search" role="search">
              <label htmlFor={`site-search-${locale}`} className="sr-only">
                {dict.search.label}
              </label>
              <input
                id={`site-search-${locale}`}
                name="query"
                type="search"
                placeholder={dict.search.placeholder}
              />
              <button type="submit">{dict.search.button}</button>
            </form>
          </div>
        </div>
        <div className="shell header-main">
          <Link href={withLocale(locale)} className="brand-mark">
            <span className="brand-wordmark" aria-hidden="true">
              <span className="brand-wordmark__lead">GX</span>
              <span className="brand-wordmark__accent">GEO</span>
            </span>
            <span className="brand-copy">
              <strong>{dict.siteName}</strong>
              <small>{dict.siteTagline}</small>
            </span>
          </Link>
          <nav className="site-nav" aria-label="Primary">
            {headerNavItems.map((item) =>
              item.external ? (
                <a key={item.href} href={item.href} className="site-nav__link" target="_self">
                  {item.label}
                </a>
              ) : (
                <Link key={item.href} href={item.href} className="site-nav__link">
                  {item.label}
                </Link>
              ),
            )}
          </nav>
        </div>
      </header>
      <main>{children}</main>
      <footer className="site-footer">
        <div className="shell footer-grid">
          <div>
            <p className="footer-kicker">{dict.siteName}</p>
            <p className="footer-summary">{dict.footer.summary}</p>
          </div>
          <div className="footer-links">
            {internalNavItems.map((item) => (
              <Link key={`footer-${item.href}`} href={item.href} className="text-link text-link--footer">
                {item.label}
              </Link>
            ))}
          </div>
          <div>
            <p className="footer-note">{dict.footer.note}</p>
          </div>
        </div>
      </footer>
      <Suspense fallback={null}>
        <AIChatWidgetLoader locale={locale} />
      </Suspense>
    </div>
  );
}
