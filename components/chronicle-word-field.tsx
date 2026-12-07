"use client";

import { useLayoutEffect, useMemo, useRef, type CSSProperties } from "react";
import type { Topic } from "@/lib/word-chronicle";
import type { Locale } from "@/lib/types";

const anchors = [
  [0.54, 0.48],
  [0.83, 0.245],
  [0.265, 0.265],
  [0.23, 0.79],
  [0.13, 0.445],
  [0.91, 0.455],
  [0.515, 0.705],
  [0.205, 0.625],
  [0.75, 0.805],
  [0.84, 0.635],
  [0.53, 0.155],
  [0.57, 0.885],
];
type Box = { left: number; right: number; top: number; bottom: number };

function arrange(panel: HTMLDivElement, words: Topic[]) {
  const width = panel.clientWidth,
    height = panel.clientHeight;
  if (!width || !height || !words.length) return;
  const scale = Math.min(width / 860, height / 560);
  const boxes: Box[] = [];
  const buttons = Array.from(panel.querySelectorAll<HTMLButtonElement>(".wc-word"));
  for (const [i, button] of buttons.entries()) {
    const ratio = words[i].count / words[0].count;
    let size =
      i === 0
        ? Math.max(36, Math.min(151, 112 * scale))
        : Math.max(width < 520 ? 14 : 18, Math.min(68, (18 + 39 * Math.pow(ratio, 0.82)) * scale));
    button.style.setProperty("--wc-size", Math.round(size) + "px");
    button.style.visibility = "hidden";
    const count = button.querySelector("sup")!;
    const limit = width * (width < 520 ? 0.68 : 0.55);
    if (button.offsetWidth + count.offsetWidth > limit) {
      size = Math.max(14, (size * limit) / (button.offsetWidth + count.offsetWidth));
      button.style.setProperty("--wc-size", Math.floor(size) + "px");
    }
    const half = button.offsetWidth / 2,
      high = button.offsetHeight / 2;
    const extra = count.offsetWidth + 3,
      gap = Math.max(3, Math.min(9, scale * 6));
    const [ax, ay] = words.length === 1 ? [0.5, 0.5] : anchors[i];
    const targetX = Math.max(half + gap, Math.min(ax * width, width - half - extra - gap));
    const targetY = Math.max(high + gap, Math.min(ay * height, height - high - gap));
    for (let step = 0; step < 3800; step++) {
      const radius = 3.1 * Math.sqrt(step),
        angle = step * 2.39996;
      const x = targetX + radius * Math.cos(angle),
        y = targetY + radius * Math.sin(angle);
      const rect = {
        left: x - half - gap,
        right: x + half + extra + gap,
        top: y - high - gap,
        bottom: y + high + gap,
      };
      if (rect.left < 0 || rect.right > width || rect.top < 0 || rect.bottom > height) continue;
      if (
        boxes.some((b) => rect.left < b.right && rect.right > b.left && rect.top < b.bottom && rect.bottom > b.top)
      )
        continue;
      boxes.push(rect);
      Object.assign(button.style, { left: x + "px", top: y + "px", visibility: "visible" });
      break;
    }
  }
}

export function ChronicleWordField({
  topics,
  selected,
  locale,
  onSelect,
}: {
  topics: Topic[];
  selected: string;
  locale: Locale;
  onSelect: (id: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const extra = topics.findIndex((t) => t.id === selected) >= anchors.length ? selected : "";
  const words = useMemo(() => {
    const top = topics.slice(0, anchors.length);
    if (extra) top[top.length - 1] = topics.find((t) => t.id === extra)!;
    return top;
  }, [topics, extra]);
  useLayoutEffect(() => {
    const panel = ref.current;
    if (!panel) return;
    let disposed = false,
      frame = 0;
    const layout = () => {
      if (!disposed) arrange(panel, words);
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(layout);
    };
    layout();
    const observer = new ResizeObserver(schedule);
    observer.observe(panel);
    document.fonts.ready.then(() => {
      if (!disposed) schedule();
    });
    return () => {
      disposed = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [words]);
  return (
    <div
      className="wc-field"
      ref={ref}
      aria-label={locale === "zh" ? "按报道篇数排列的热词" : "Topics by article count"}
    >
      {words.map((t, i) => (
        <button
          key={t.id}
          type="button"
          className={"wc-word" + (i === 0 ? " wc-lead" : "")}
          aria-pressed={selected === t.id}
          aria-label={locale === "zh" ? t.label + "，" + t.count + " 篇" : t.label + ", " + t.count + " articles"}
          title={t.label + " · " + t.count}
          onClick={() => onSelect(t.id)}
          style={{ left: anchors[i][0] * 100 + "%", top: anchors[i][1] * 100 + "%" } as CSSProperties}
        >
          {t.label}
          <sup aria-hidden="true">
            {t.count}
            <small>{locale === "zh" ? "篇" : ""}</small>
          </sup>
        </button>
      ))}
    </div>
  );
}
