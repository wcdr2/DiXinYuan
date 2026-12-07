"use client";

import { useEffect, useState } from "react";
import type { AtlasSnapshot } from "@/lib/map-atlas-runtime";

export function useLiveAtlas(initial: AtlasSnapshot | null) {
  const [data, setData] = useState(initial?.data ?? null);
  const [checked, setChecked] = useState(initial?.checkedAt ?? "");
  const [online, setOnline] = useState(Boolean(initial));
  useEffect(() => {
    let etag = initial ? '"' + initial.revision + '"' : "";
    let controller: AbortController | null = null;
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;

    async function refresh() {
      if (stopped || document.hidden || controller) return;
      controller = new AbortController();
      const deadline = setTimeout(() => controller?.abort(), 20000);
      try {
        const response = await fetch("/api/map/atlas", {
          cache: "no-store",
          headers: etag ? { "If-None-Match": etag } : {},
          signal: controller.signal,
        });
        if (response.status !== 304) {
          if (!response.ok) throw new Error("Atlas unavailable");
          const next: AtlasSnapshot["data"] = await response.json();
          if (stopped) return;
          setData(next);
          etag = response.headers.get("ETag") ?? "";
        }
        if (!stopped) {
          setChecked(response.headers.get("X-Atlas-Checked-At") || new Date().toISOString());
          setOnline(true);
        }
      } catch {
        if (!stopped) setOnline(false);
      } finally {
        clearTimeout(deadline);
        controller = null;
        if (!stopped && !document.hidden) timer = setTimeout(refresh, 5000);
      }
    }
    function resume() {
      clearTimeout(timer);
      if (!document.hidden) void refresh();
    }
    timer = setTimeout(refresh, initial ? 5000 : 0);
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", resume);
    return () => {
      stopped = true;
      clearTimeout(timer);
      controller?.abort();
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", resume);
    };
  }, [initial]);
  return { data, online, checked };
}
