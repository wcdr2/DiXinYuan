import { wordNewsHref } from "@/lib/news-insights";
import Link from "next/link";
import type { CSSProperties } from "react";
import { getDictionary, withLocale } from "@/lib/site";
import type { Locale, WordCloudItem } from "@/lib/types";

interface WordCloudProps {
  locale: Locale;
  items: WordCloudItem[];
  variant?: "light" | "dark";
  mode?: "preview" | "insight";
  maxItems?: number;
  showPrompt?: boolean;
}

type WordChipLevel = "featured" | "strong" | "medium" | "normal" | "small";

interface WordPosition {
  x: number;
  y: number;
}

type RadialWordStyle = CSSProperties & {
  "--word-x": string;
  "--word-y": string;
  "--word-x-sm": string;
  "--word-y-sm": string;
  "--word-size": string;
  "--word-size-md": string;
  "--word-size-sm": string;
  "--word-max": string;
  "--word-color": string;
  "--word-glow": string;
  "--word-z": number;
};

const insightPositions: WordPosition[] = [
  { x: 50, y: 50 },
  { x: 18, y: 48 },
  { x: 82, y: 48 },
  { x: 34, y: 29 },
  { x: 66, y: 29 },
  { x: 34, y: 72 },
  { x: 66, y: 72 },
  { x: 50, y: 16 },
  { x: 50, y: 86 },
  { x: 14, y: 25 },
  { x: 86, y: 25 },
  { x: 14, y: 78 },
  { x: 86, y: 78 },
  { x: 26, y: 12 },
  { x: 74, y: 12 },
  { x: 27, y: 91 },
];

const insightMobilePositions: WordPosition[] = [
  { x: 50, y: 51 },
  { x: 18, y: 35 },
  { x: 82, y: 35 },
  { x: 18, y: 67 },
  { x: 82, y: 67 },
  { x: 50, y: 23 },
  { x: 50, y: 79 },
  { x: 20, y: 18 },
  { x: 80, y: 18 },
  { x: 20, y: 86 },
  { x: 80, y: 86 },
  { x: 50, y: 94 },
  { x: 50, y: 10 },
  { x: 12, y: 52 },
  { x: 88, y: 52 },
  { x: 50, y: 66 },
];

const previewPositions: WordPosition[] = [
  { x: 50, y: 50 },
  { x: 28, y: 36 },
  { x: 72, y: 36 },
  { x: 35, y: 66 },
  { x: 65, y: 66 },
  { x: 50, y: 22 },
  { x: 50, y: 82 },
  { x: 19, y: 58 },
  { x: 81, y: 58 },
  { x: 22, y: 21 },
  { x: 78, y: 21 },
  { x: 23, y: 86 },
  { x: 15, y: 10 },
  { x: 85, y: 10 },
];

const previewMobilePositions: WordPosition[] = [
  { x: 50, y: 52 },
  { x: 18, y: 37 },
  { x: 82, y: 37 },
  { x: 22, y: 68 },
  { x: 78, y: 68 },
  { x: 50, y: 24 },
  { x: 50, y: 82 },
  { x: 18, y: 20 },
  { x: 82, y: 20 },
  { x: 18, y: 86 },
  { x: 82, y: 86 },
  { x: 50, y: 94 },
  { x: 10, y: 53 },
  { x: 90, y: 53 },
];

const fontScale: Record<NonNullable<WordCloudProps["mode"]>, Record<WordChipLevel, number>> = {
  insight: {
    featured: 4.6,
    strong: 2.36,
    medium: 1.52,
    normal: 0.98,
    small: 0.78,
  },
  preview: {
    featured: 1.94,
    strong: 1.16,
    medium: 0.84,
    normal: 0.66,
    small: 0.56,
  },
};

const minFontScale: Record<NonNullable<WordCloudProps["mode"]>, Record<WordChipLevel, number>> = {
  insight: {
    featured: 2.5,
    strong: 1.36,
    medium: 0.9,
    normal: 0.62,
    small: 0.56,
  },
  preview: {
    featured: 1.28,
    strong: 0.78,
    medium: 0.62,
    normal: 0.48,
    small: 0.44,
  },
};

const lineCapacity: Record<WordChipLevel, number> = {
  featured: 6.8,
  strong: 5.6,
  medium: 6.8,
  normal: 7.6,
  small: 8.4,
};

const maxWidthScale: Record<NonNullable<WordCloudProps["mode"]>, Record<WordChipLevel, string>> = {
  insight: {
    featured: "clamp(260px, 48cqw, 620px)",
    strong: "clamp(120px, 19cqw, 260px)",
    medium: "clamp(104px, 15cqw, 210px)",
    normal: "clamp(82px, 11cqw, 150px)",
    small: "clamp(72px, 9cqw, 124px)",
  },
  preview: {
    featured: "clamp(118px, 66cqw, 246px)",
    strong: "clamp(74px, 24cqw, 132px)",
    medium: "clamp(64px, 20cqw, 112px)",
    normal: "clamp(54px, 15cqw, 88px)",
    small: "clamp(48px, 13cqw, 78px)",
  },
};

const insightWordPalette = [
  ["#0b5b83", "rgba(77, 170, 220, 0.32)"],
  ["#056f8a", "rgba(70, 194, 218, 0.22)"],
  ["#1c4d84", "rgba(95, 150, 230, 0.2)"],
  ["#0a7a6e", "rgba(65, 206, 187, 0.18)"],
  ["#315d83", "rgba(112, 175, 226, 0.16)"],
  ["#526277", "rgba(112, 146, 188, 0.14)"],
] as const;

const previewWordPalette = [
  ["#f8fdff", "rgba(61, 181, 255, 0.4)"],
  ["#064c72", "rgba(90, 205, 255, 0.2)"],
  ["#126a9c", "rgba(80, 177, 255, 0.22)"],
  ["#037b84", "rgba(65, 216, 218, 0.18)"],
  ["#214b7d", "rgba(108, 161, 255, 0.18)"],
  ["#3f5f82", "rgba(112, 175, 226, 0.16)"],
] as const;

function getChipLevel(index: number, total: number): WordChipLevel {
  if (index === 0) {
    return "featured";
  }

  if (index < Math.min(3, total)) {
    return "strong";
  }

  if (index < Math.min(7, total)) {
    return "medium";
  }

  if (index < Math.min(14, total)) {
    return "normal";
  }

  return "small";
}

function getPosition(index: number, mode: NonNullable<WordCloudProps["mode"]>): WordPosition {
  const positions = mode === "preview" ? previewPositions : insightPositions;

  if (positions[index]) {
    return positions[index];
  }

  const fallbackIndex = index - positions.length;
  const angle = (fallbackIndex * 137.5 - 92) * (Math.PI / 180);
  const radius = mode === "preview" ? 30 : 36;

  return {
    x: 50 + Math.cos(angle) * radius,
    y: 50 + Math.sin(angle) * radius * 0.72,
  };
}

function getMobilePosition(index: number, mode: NonNullable<WordCloudProps["mode"]>): WordPosition {
  const positions = mode === "preview" ? previewMobilePositions : insightMobilePositions;

  if (positions[index]) {
    return positions[index];
  }

  return getPosition(index, mode);
}

function getTermLoad(term: string) {
  return Array.from(term.trim()).reduce((total, char) => {
    if (/\s/.test(char)) {
      return total + 0.32;
    }

    if (/[\u3400-\u9fff]/.test(char)) {
      return total + 1;
    }

    if (/[A-Z]/.test(char)) {
      return total + 0.68;
    }

    if (/[a-z0-9]/.test(char)) {
      return total + 0.56;
    }

    return total + 0.82;
  }, 0);
}

function getFontSize(mode: NonNullable<WordCloudProps["mode"]>, level: WordChipLevel, term: string) {
  const base = fontScale[mode][level];
  const minimum = minFontScale[mode][level];
  const load = Math.max(1, getTermLoad(term));
  const capacity = lineCapacity[level] * (mode === "preview" ? 0.88 : 1);
  const longTermFactor = load > capacity ? Math.max(0.58, capacity / load) : 1;
  const compactTermFactor = level === "featured" && load <= 3 ? 1.06 : 1;

  return Math.max(minimum, base * longTermFactor * compactTermFactor);
}

function getWordStyle(
  item: WordCloudItem,
  index: number,
  total: number,
  mode: NonNullable<WordCloudProps["mode"]>,
  level: WordChipLevel,
): RadialWordStyle {
  const position = getPosition(index, mode);
  const mobilePosition = getMobilePosition(index, mode);
  const fontSize = getFontSize(mode, level, item.term);
  const palette = mode === "preview" ? previewWordPalette : insightWordPalette;
  const [color, glow] = palette[index % palette.length];

  return {
    "--word-x": `${position.x}%`,
    "--word-y": `${position.y}%`,
    "--word-x-sm": `${mobilePosition.x}%`,
    "--word-y-sm": `${mobilePosition.y}%`,
    "--word-size": `${fontSize.toFixed(2)}rem`,
    "--word-size-md": `${(fontSize * (mode === "preview" ? 0.9 : 0.82)).toFixed(2)}rem`,
    "--word-size-sm": `${(fontSize * (mode === "preview" ? 0.68 : 0.52)).toFixed(2)}rem`,
    "--word-max": maxWidthScale[mode][level],
    "--word-color": color,
    "--word-glow": glow,
    "--word-z": total - index,
  };
}

export function WordCloud({
  locale,
  items,
  variant = "light",
  mode = "insight",
  maxItems,
  showPrompt = true,
}: WordCloudProps) {
  const dict = getDictionary(locale);
  const visibleItems = items
    .slice()
    .sort((left, right) => right.weight - left.weight || right.articleCount - left.articleCount)
    .slice(0, maxItems ?? (mode === "preview" ? 14 : 20));

  if (visibleItems.length === 0) {
    return (
      <div className={`word-cloud-panel word-cloud-panel--${mode}`}>
        {showPrompt ? <p className="panel-note">{dict.wordCloud.prompt}</p> : null}
        <div className="empty-inline">{dict.wordCloud.empty}</div>
      </div>
    );
  }

  return (
    <div className={`word-cloud-panel word-cloud-panel--${mode}`}>
      {showPrompt ? <p className="panel-note">{dict.wordCloud.prompt}</p> : null}
      <div className={`word-cloud word-cloud--${mode}`} aria-label={dict.pageIntro.cloudTitle}>
        {visibleItems.map((item, index) => {
          const level = getChipLevel(index, visibleItems.length);
          const style = getWordStyle(item, index, visibleItems.length, mode, level);

          return (
            <Link
              key={`${item.category}-${item.term}`}
              href={wordNewsHref(locale, item)}
              className={`word-chip word-chip--${variant} word-chip--${level}`}
              style={style}
              title={`${item.term} · ${item.articleCount} ${dict.wordCloud.articleCount}`}
              aria-label={`${item.term}, ${item.articleCount} ${dict.wordCloud.articleCount}`}
            >
              <span>{item.term}</span>
              <small>{item.articleCount}</small>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
