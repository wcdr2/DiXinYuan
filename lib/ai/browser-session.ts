import type { Locale } from "@/lib/types";
import { localizedHref } from "./scenarios";

export const conversationKey = "gxgeo:assistant:conversation:v1";
const originKey = "gxgeo:assistant:origin:v1";
export function readTab<T>(key: string): T | null {
  try { return JSON.parse(sessionStorage.getItem(key) ?? "null"); } catch { return null; }
}
export function writeTab(key: string, value: unknown) {
  try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* Storage can be disabled. */ }
}
export function captureOrigin() {
  writeTab(originKey, { url: location.pathname + location.search + location.hash, y: window.scrollY });
}
export function getOrigin(locale: Locale) {
  const item = readTab<{url: string; y: number}>(originKey);
  const url = item?.url ?? "";
  if (/^\/(zh|en)(?:[/?#]|$)/.test(url) && !url.includes("\\") && !/^\/(zh|en)\/assistant(?:[/?#]|$)/.test(url)) {
    return {url: localizedHref(url, locale), y: Number.isFinite(item?.y) ? item!.y : 0};
  }
  return {url:"/" + locale, y:0};
}
export const restoreKey = "gxgeo:assistant:restore";
