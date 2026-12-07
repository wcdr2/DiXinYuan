import {
  beibuGulfTheme,
  guangxiProvince,
  guangxiRegionNameToId,
  guangxiRegionScopes,
  guangxiRegionSearchTerms,
} from "../datasets/seed/guangxi-regions-base.mjs";

const guangxiRegionIdSet = new Set(guangxiRegionScopes.map((scope) => scope.id));
const guangxiRegionEntries = Object.entries(guangxiRegionNameToId).sort((left, right) => right[0].length - left[0].length);
const beibuThemeTerms = [beibuGulfTheme.labelZh, ...(beibuGulfTheme.aliases ?? [])];

export const listLikeUrlPatterns = [
  /\/list(?:[_/-]|$)/i,
  /\/lists\/index\//i,
  /\/content\/index\//i,
  /\/news\/list_/i,
  /\/xyxw\.htm$/i,
  /\/Applications\/Observing_the_Earth$/i,
  /\/zfwj\/zxwj\/?$/i,
  /\/xwzx\/?$/i,
];

const blockedOriginalHosts = new Set(["gzw.gxzf.gov.cn", "gxt.gxzf.gov.cn"]);

export function cleanWhitespace(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

export function decodeHtmlEntities(value) {
  return String(value ?? "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number.parseInt(dec, 10)));
}

export function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

export function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function containsTerm(text, term) {
  const lowerText = String(text ?? "").toLowerCase();
  const lowerTerm = String(term ?? "").toLowerCase();
  if (!lowerTerm) {
    return false;
  }
  if (/[\u4e00-\u9fa5]/.test(lowerTerm)) {
    return lowerText.includes(lowerTerm);
  }
  return new RegExp(`\\b${escapeRegExp(lowerTerm)}\\b`, "i").test(lowerText);
}

export function detectGuangxi(article) {
  if (typeof article.isGuangxiRelated === "boolean") {
    return article.isGuangxiRelated;
  }

  const rawTags = article.regionTags ?? [];
  if (rawTags.some((tag) => guangxiRegionNameToId[tag])) {
    return true;
  }
  if (rawTags.some((tag) => beibuThemeTerms.includes(tag))) {
    return true;
  }

  const text = articleTextForMatching(article);
  return guangxiRegionSearchTerms.some((term) => text.includes(term));
}

export function articleTextForMatching(article) {
  return `${article.title} ${article.summary} ${(article.keywords ?? []).join(" ")} ${article.sourceName ?? ""} ${(article.regionTags ?? []).join(" ")}`;
}

function collectMentionedRegionIds(text) {
  const matched = new Set();
  const normalized = String(text ?? "");

  guangxiRegionEntries.forEach(([term, regionId]) => {
    if (term && normalized.includes(term)) {
      matched.add(regionId);
    }
  });

  if (beibuThemeTerms.some((term) => term && normalized.includes(term))) {
    beibuGulfTheme.memberCityIds.forEach((cityId) => matched.add(cityId));
  }

  return matched;
}

export function resolveArticleRegionIds(article, entityLookup = new Map()) {
  const matched = new Set();
  const rawTags = article.regionTags ?? [];

  rawTags.forEach((tag) => {
    const regionId = guangxiRegionNameToId[tag];
    if (regionId) {
      matched.add(regionId);
    }
  });

  if (rawTags.some((tag) => beibuThemeTerms.includes(tag))) {
    beibuGulfTheme.memberCityIds.forEach((cityId) => matched.add(cityId));
  }

  collectMentionedRegionIds(articleTextForMatching(article)).forEach((regionId) => matched.add(regionId));

  (article.entityIds ?? []).forEach((entityId) => {
    const entity = entityLookup.get(entityId);
    (entity?.regionIds ?? []).forEach((regionId) => {
      if (guangxiRegionIdSet.has(regionId) && regionId !== guangxiProvince.id) {
        matched.add(regionId);
      }
    });
  });

  if (matched.size > 0) {
    matched.add(guangxiProvince.id);
  } else if (detectGuangxi(article)) {
    matched.add(guangxiProvince.id);
  }

  return matched;
}

export function isBlockedOriginalUrl(value) {
  if (!value) {
    return false;
  }

  try {
    const parsed = new URL(value);
    return blockedOriginalHosts.has(parsed.hostname);
  } catch {
    return false;
  }
}

export function isSpecificSourceUrl(originalUrl, sourceUrl) {
  if (!originalUrl || isBlockedOriginalUrl(originalUrl)) {
    return false;
  }

  try {
    const original = new URL(originalUrl);
    const source = sourceUrl ? new URL(sourceUrl) : null;
    const originalPath = original.pathname.replace(/\/+$/, "") || "/";
    const sourcePath = source ? source.pathname.replace(/\/+$/, "") || "/" : "/";

    if (originalPath === "/" && !original.search) {
      return false;
    }

    if (source && original.origin === source.origin && originalPath === sourcePath && !original.search) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

export function isDetailLikeUrl(value) {
  if (!value) {
    return false;
  }

  try {
    const parsed = new URL(value);
    const currentPath = parsed.pathname.replace(/\/+$/, "") || "/";
    if (currentPath === "/") {
      return false;
    }

    return !listLikeUrlPatterns.some((pattern) => pattern.test(currentPath));
  } catch {
    return false;
  }
}

export function normalizeTitleKey(value) {
  return decodeHtmlEntities(cleanWhitespace(value))
    .toLowerCase()
    .replace(/[\s:：,，。、“”"'‘’()（）\[\]【】·•—-]+/g, "");
}

export function articleQualityScore(article) {
  let score = 0;

  if (isSpecificSourceUrl(article.originalUrl, article.sourceUrl) && isDetailLikeUrl(article.originalUrl)) {
    score += 8;
  }

  if (!isBlockedOriginalUrl(article.originalUrl)) {
    score += 3;
  }

  score += Math.min(article.keywords.length, 5);
  if ((article.summary ?? "").length >= 80) {
    score += 1;
  }

  return score;
}
