"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { captureOrigin, getOrigin, readTab, restoreKey, writeTab } from "@/lib/ai/browser-session";
import { getDictionary } from "@/lib/site";
import type { Locale } from "@/lib/types";

export function AIChatWidget({ locale }: {locale: Locale}) {
  const path = usePathname();
  const trigger = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (!readTab(restoreKey)) return;
    const target = getOrigin(locale);
    if (path !== new URL(target.url, location.origin).pathname) return;
    const frame = requestAnimationFrame(() => {
      window.scrollTo({top:target.y, behavior:"instant"});
      trigger.current?.focus({preventScroll:true});
      writeTab(restoreKey, false);
    });
    return () => cancelAnimationFrame(frame);
  }, [path, locale]);
  if (path === "/" + locale + "/assistant") return null;
  const copy = getDictionary(locale).ai;
  return <div className="ai-chat-widget"><Link ref={trigger} prefetch={false} className="ai-chat-button"
    aria-label={copy.open} href={`/${locale}/assistant`} onClick={captureOrigin}>
    <span className="ai-chat-button__label">{copy.button}</span>
  </Link></div>;
}
