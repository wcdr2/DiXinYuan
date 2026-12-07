import {
  guangxiProvince,
  guangxiRegionLabelById,
} from "../datasets/seed/guangxi-regions-base.mjs";
import {
  unique,
  containsTerm,
  detectGuangxi,
  resolveArticleRegionIds,
  normalizeTitleKey,
  articleQualityScore,
} from "./news-matching.mjs";

const industryChainPhases = [
  { phase: "upstream", labelZh: "上游基础支撑", labelEn: "Upstream Foundations" },
  { phase: "midstream", labelZh: "中游平台服务", labelEn: "Midstream Platforms" },
  { phase: "downstream", labelZh: "下游场景应用", labelEn: "Downstream Applications" },
  { phase: "feedback", labelZh: "反馈治理", labelEn: "Feedback Governance" },
];

const industryChainBlueprint = [
  {
    id: "core-hardware",
    phase: "upstream",
    labelZh: "核心硬件装备",
    labelEn: "Core Hardware",
    descriptionZh: "测绘装备、北斗终端、激光雷达和无人机构成空间信息获取的硬件底座。",
    descriptionEn: "Surveying equipment, BeiDou terminals, LiDAR and UAVs form the hardware base for spatial data acquisition.",
    keywords: ["测绘装备", "北斗终端", "北斗", "激光雷达", "无人机", "航测", "GNSS", "高精度定位", "传感器", "低空"],
  },
  {
    id: "base-software",
    phase: "upstream",
    labelZh: "基础软件平台",
    labelEn: "Base Software",
    descriptionZh: "GIS、遥感解译、时空数据库和多语种平台支撑本地化软件服务能力。",
    descriptionEn: "GIS, remote-sensing interpretation, spatiotemporal databases and multilingual platforms support localized software services.",
    keywords: ["GIS", "地理信息系统", "遥感解译", "时空数据库", "软件平台", "国产GIS", "GeoAI", "InSAR", "LandSAR", "GXRS"],
  },
  {
    id: "base-data",
    phase: "upstream",
    labelZh: "基础数据资源",
    labelEn: "Base Data Resources",
    descriptionZh: "基础测绘、实景三维、卫星遥感和北斗时空基准数据形成产业核心生产资料。",
    descriptionEn: "Surveying, 3D reality, satellite imagery and BeiDou reference data form the industry's core production material.",
    keywords: ["基础测绘", "实景三维", "卫星遥感", "遥感影像", "天地图", "基础地理信息", "时空基准", "三维模型", "数据资源", "影像数据"],
  },
  {
    id: "spatial-processing",
    phase: "midstream",
    labelZh: "空间数据加工",
    labelEn: "Spatial Data Processing",
    descriptionZh: "遥感影像解译、三维建模、地理信息建库和地图编制推动数据加工智能化。",
    descriptionEn: "Image interpretation, 3D modeling, geodatabase construction and map production make processing more intelligent.",
    keywords: ["数据加工", "影像解译", "三维建模", "地理信息数据建库", "地图编制", "AI解译", "自动化建模", "点云", "分类准确率"],
  },
  {
    id: "spatiotemporal-platform",
    phase: "midstream",
    labelZh: "时空大数据平台",
    labelEn: "Spatiotemporal Platforms",
    descriptionZh: "省市县三级时空大数据平台承接空间数据汇聚、接口服务和智慧城市底座。",
    descriptionEn: "Province-city-county spatiotemporal platforms aggregate spatial data, APIs and smart-city foundations.",
    keywords: ["时空大数据", "数字广西", "智慧城市", "时空大脑", "一张图", "数据平台", "接口", "空间信息服务", "数字孪生平台"],
  },
  {
    id: "industry-solutions",
    phase: "midstream",
    labelZh: "行业解决方案",
    labelEn: "Industry Solutions",
    descriptionZh: "面向自然资源、林业、水利、农业、交通、应急等行业形成综合解决方案。",
    descriptionEn: "Integrated solutions are developed for natural resources, forestry, water, agriculture, transport and emergency domains.",
    keywords: ["解决方案", "自然资源", "林业", "水利", "农业", "交通", "应急", "行业应用", "国土空间", "智慧园区"],
  },
  {
    id: "government-applications",
    phase: "downstream",
    labelZh: "政务应用场景",
    labelEn: "Government Applications",
    descriptionZh: "自然资源管理、智慧城市、应急管理和交通水利是成熟度最高的下游应用。",
    descriptionEn: "Natural-resource governance, smart cities, emergency management and transport-water projects are the most mature applications.",
    keywords: ["政务", "自然资源管理", "国土空间规划", "耕地保护", "执法监察", "智慧交通", "应急管理", "防灾减灾", "平陆运河"],
  },
  {
    id: "industrial-applications",
    phase: "downstream",
    labelZh: "产业应用场景",
    labelEn: "Industrial Applications",
    descriptionZh: "智慧农业、林业管理、电力巡检和产业升级形成增长最快的应用需求。",
    descriptionEn: "Smart agriculture, forestry management, power inspection and industrial upgrading create fast-growing demand.",
    keywords: ["智慧农业", "甘蔗", "林业", "电力巡检", "产业应用", "精准管控", "农业遥感", "森林火灾", "无人机巡检"],
  },
  {
    id: "low-altitude-economy",
    phase: "downstream",
    labelZh: "低空经济支撑",
    labelEn: "Low-altitude Economy",
    descriptionZh: "低空三维时空底座、飞行服务保障和无人机场景成为新的产业增长点。",
    descriptionEn: "Low-altitude 3D spatiotemporal bases, flight services and UAV scenarios are emerging growth engines.",
    keywords: ["低空经济", "低空", "飞行服务", "起降场地", "通用机场", "无人机产业", "空域三维地图", "飞行态势", "低空遥感"],
  },
  {
    id: "asean-cross-border",
    phase: "downstream",
    labelZh: "东盟跨境应用",
    labelEn: "ASEAN Cross-border Applications",
    descriptionZh: "跨境北斗服务、遥感应用、智慧城市和技术输出形成广西差异化优势。",
    descriptionEn: "Cross-border BeiDou services, remote-sensing applications, smart cities and technology export define Guangxi's edge.",
    keywords: ["东盟", "中国—东盟", "跨境", "RCEP", "卫星导航", "遥感应用中心", "泰国", "老挝", "柬埔寨", "印度尼西亚", "技术输出"],
  },
  {
    id: "policy-path",
    phase: "feedback",
    labelZh: "政策作用路径",
    labelEn: "Policy Transmission",
    descriptionZh: "追踪政策目标、资源配置和环境优化，识别制度波动对产业链的传导影响。",
    descriptionEn: "Tracks policy goals, resource allocation and governance environment to read policy transmission across the chain.",
    keywords: ["政策", "行动方案", "规划", "目标", "财政投入", "资源配置", "审批", "制度", "政策传导", "数据开放"],
  },
  {
    id: "factor-response",
    phase: "feedback",
    labelZh: "要素响应速度",
    labelEn: "Factor Response Speed",
    descriptionZh: "衡量技术响应、市场响应和制度响应的周期与滞后，定位短板环节。",
    descriptionEn: "Measures technology, market and institutional response cycles to identify weak links.",
    keywords: ["响应速度", "技术响应", "市场响应", "制度响应", "企业数量", "资质单位", "配套细则", "周期", "时滞"],
  },
  {
    id: "benefit-evaluation",
    phase: "feedback",
    labelZh: "效益量化评估",
    labelEn: "Benefit Evaluation",
    descriptionZh: "以投入产出比、产业贡献率、服务覆盖度和跨境效益评估产业运行状态。",
    descriptionEn: "Evaluates operating status through input-output ratio, contribution, coverage and cross-border benefits.",
    keywords: ["效益", "投入产出", "贡献率", "服务覆盖", "节约财政", "访问量", "覆盖率", "合同金额", "评估"],
  },
];

function isGenericIndustryTitle(article) {
  const titleKey = normalizeTitleKey(article.title);
  const sourceKey = normalizeTitleKey(article.sourceName);
  if (!titleKey || !sourceKey) {
    return false;
  }

  return titleKey === sourceKey || (titleKey.includes("官方网站") && titleKey.includes(sourceKey));
}

function industryEvidenceKey(article) {
  return normalizeTitleKey(article.title) || article.id;
}

function industryEvidenceRank(article) {
  const summaryScore = Math.min(String(article.summary ?? "").length / 120, 2);
  const titlePenalty = isGenericIndustryTitle(article) ? -6 : 0;
  return articleQualityScore(article) + summaryScore + titlePenalty;
}

function mergeIndustryEvidenceArticle(current, article, stageId) {
  if (!current) {
    return {
      ...article,
      stageIds: [stageId],
    };
  }

  const stageIds = unique([...current.stageIds, stageId]);
  const shouldReplace =
    industryEvidenceRank(article) > industryEvidenceRank(current) ||
    (industryEvidenceRank(article) === industryEvidenceRank(current) && article.publishedAt.localeCompare(current.publishedAt) > 0);

  return {
    ...(shouldReplace ? article : current),
    stageIds,
  };
}

function includesIndustryTerm(text, term) {
  if (!term) {
    return false;
  }
  return containsTerm(text, term);
}

function scoreIndustryArticle(article, stage) {
  const fields = [
    { value: article.title, weight: 5 },
    { value: article.summary, weight: 3 },
    { value: (article.keywords ?? []).join(" "), weight: 4 },
    { value: (article.regionTags ?? []).join(" "), weight: 2 },
    { value: article.sourceName, weight: 1 },
  ];
  let score = 0;
  const matchedTerms = new Set();

  for (const term of stage.keywords) {
    for (const field of fields) {
      if (includesIndustryTerm(field.value, term)) {
        score += field.weight;
        matchedTerms.add(term);
      }
    }
  }

  if (article.isGuangxiRelated) {
    score += 1.5;
  }
  if (stage.phase === "feedback" && article.category === "policy") {
    score += 2.5;
  }
  if (stage.phase === "downstream" && article.category === "enterprise") {
    score += 1.2;
  }
  if (stage.phase === "midstream" && article.category === "technology") {
    score += 1.5;
  }

  return {
    score,
    matchedTerms: [...matchedTerms],
  };
}

function clampNumber(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function daysBetween(left, right) {
  const leftTime = new Date(left).getTime();
  const rightTime = new Date(right).getTime();
  if (!Number.isFinite(leftTime) || !Number.isFinite(rightTime)) {
    return 365;
  }
  return Math.abs(leftTime - rightTime) / 86_400_000;
}

function trendFromScores(recentScore, previousScore, confidence) {
  if (confidence < 26 && previousScore > recentScore * 1.25) {
    return "risk_watch";
  }
  if (recentScore >= previousScore * 1.18 && recentScore >= 4) {
    return "rising";
  }
  if (recentScore < previousScore * 0.72 && previousScore >= 4) {
    return "adjusting";
  }
  return "stable";
}

function collectSignalTerms(articleMatches, preferredTerms, limit) {
  const bag = new Map();
  for (const match of articleMatches) {
    match.matchedTerms.forEach((term) => {
      bag.set(term, (bag.get(term) ?? 0) + match.score);
    });
  }
  preferredTerms.forEach((term, index) => {
    if (bag.has(term)) {
      bag.set(term, (bag.get(term) ?? 0) + Math.max(1, 4 - index));
    }
  });
  return [...bag.entries()]
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0], "zh-CN"))
    .map(([term]) => term)
    .slice(0, limit);
}

function stageTrendLabelZh(trend) {
  return {
    rising: "上升",
    stable: "稳定增强",
    adjusting: "结构调整",
    risk_watch: "关注风险",
  }[trend] ?? "稳定增强";
}

function stageTrendLabelEn(trend) {
  return {
    rising: "rising",
    stable: "steadily strengthening",
    adjusting: "structural adjustment",
    risk_watch: "risk watch",
  }[trend] ?? "steadily strengthening";
}

function buildIndustryForecast(stages, sampleCount, generatedAt) {
  const strongest = stages.filter((stage) => stage.evidenceCount > 0).sort((left, right) => right.heatScore - left.heatScore)[0];
  const rising = stages
    .filter((stage) => stage.trend === "rising")
    .sort((left, right) => right.growthRate - left.growthRate)
    .slice(0, 3);
  const riskStages = stages
    .filter((stage) => stage.trend === "risk_watch" || stage.riskSignals.length > 0)
    .sort((left, right) => right.evidenceCount - left.evidenceCount)
    .slice(0, 3);
  const driversZh = unique([
    ...rising.map((stage) => `${stage.labelZh}${stageTrendLabelZh(stage.trend)}`),
    ...stages
      .slice()
      .sort((left, right) => right.evidenceCount - left.evidenceCount)
      .slice(0, 3)
      .flatMap((stage) => stage.opportunitySignals.slice(0, 1)),
  ]).slice(0, 5);
  const driversEn = rising.length
    ? rising.map((stage) => `${stage.labelEn} is ${stageTrendLabelEn(stage.trend)}`)
    : [strongest ? `${strongest.labelEn} has the strongest evidence base` : "Evidence remains broadly distributed"];
  const risksZh = unique(
    riskStages.flatMap((stage) => [
      `${stage.labelZh}需关注${stage.riskSignals[0] ?? "证据不足"}`,
    ]),
  ).slice(0, 4);
  const risksEn = riskStages.length
    ? riskStages.map((stage) => `${stage.labelEn} needs attention on ${stage.riskSignals[0] ?? "thin evidence"}`)
    : ["No concentrated risk signal is detected from the current site evidence."];
  const recommendationsZh = [
    "优先跟踪低空经济、东盟跨境应用与时空大数据平台的新增新闻证据。",
    "将政策作用路径、要素响应速度和效益评估作为趋势复核指标。",
    "对证据较弱链段保持人工复核，避免用单篇新闻放大趋势判断。",
  ];
  const recommendationsEn = [
    "Track new evidence on low-altitude economy, ASEAN applications and spatiotemporal platforms first.",
    "Use policy transmission, factor response and benefit evaluation as validation metrics.",
    "Keep manual review for thin-evidence stages to avoid over-reading single articles.",
  ];

  return {
    summaryZh: strongest
      ? `本期共有 ${sampleCount} 篇新闻命中产业链。热度最高的是「${strongest.labelZh}」，有 ${strongest.evidenceCount} 篇去重报道支撑。${rising.length ? "近期呈上升趋势的链段包括" + rising.map((stage) => "「" + stage.labelZh + "」").join("、") + "。" : "近期没有链段达到模型的上升阈值。"}`
      : "本期没有命中产业链的新闻，证据不足，暂无法判断趋势。",
    summaryEn: strongest
      ? `Of ${sampleCount} matching reports, ${strongest.evidenceCount} support the highest-heat stage, ${strongest.labelEn}. ${rising.length ? "Rising stages include " + rising.map((stage) => stage.labelEn).join(", ") + "." : "No stage reached the rising threshold."}`
      : "There are no matching reports to support a trend assessment.",
    driversZh,
    driversEn,
    risksZh: risksZh.length ? risksZh : ["当前未发现集中风险信号，但仍需关注高端硬件、本地龙头和数据共享机制。"],
    risksEn,
    recommendationsZh,
    recommendationsEn,
    model: "deterministic-fallback",
    generatedAt,
  };
}

function yearFromDate(value) {
  const year = new Date(value).getFullYear();
  return Number.isFinite(year) ? year : new Date().getFullYear();
}

function isGuangxiIndustryArticle(article) {
  if (detectGuangxi(article)) {
    return true;
  }
  const tags = article.regionTags ?? [];
  return tags.some((tag) => tag && tag !== "全国");
}

function linearFit(points) {
  if (points.length < 2) {
    return null;
  }

  const x0 = points[0].year;
  const normalized = points.map((point) => ({
    x: point.year - x0,
    y: point.value,
  }));
  const meanX = normalized.reduce((total, point) => total + point.x, 0) / normalized.length;
  const meanY = normalized.reduce((total, point) => total + point.y, 0) / normalized.length;
  const denominator = normalized.reduce((total, point) => total + (point.x - meanX) ** 2, 0);
  const slope = denominator
    ? normalized.reduce((total, point) => total + (point.x - meanX) * (point.y - meanY), 0) / denominator
    : 0;
  const intercept = meanY - slope * meanX;

  return {
    predict(year) {
      return intercept + slope * (year - x0);
    },
    slope,
  };
}

function buildTrendBacktest(actualPoints) {
  const predictions = [];

  for (let index = 2; index < actualPoints.length; index += 1) {
    const history = actualPoints.slice(0, index);
    const fit = linearFit(history);
    if (!fit) {
      continue;
    }
    const actual = actualPoints[index].value;
    const predicted = fit.predict(actualPoints[index].year);
    predictions.push({ actual, predicted });
  }

  if (!predictions.length) {
    return { mape: 0, rmse: 0, r2: 0, accuracy: 0 };
  }

  const mape = predictions.reduce(
    (total, point) => total + Math.abs(point.actual - point.predicted) / Math.max(Math.abs(point.actual), 1),
    0,
  ) / predictions.length * 100;
  const rmse = Math.sqrt(
    predictions.reduce((total, point) => total + (point.actual - point.predicted) ** 2, 0) / predictions.length,
  );
  const meanActual = predictions.reduce((total, point) => total + point.actual, 0) / predictions.length;
  const ssRes = predictions.reduce((total, point) => total + (point.actual - point.predicted) ** 2, 0);
  const ssTot = predictions.reduce((total, point) => total + (point.actual - meanActual) ** 2, 0);
  const r2 = ssTot ? 1 - ssRes / ssTot : 0;

  return {
    mape: Math.round(mape * 100) / 100,
    rmse: Math.round(rmse * 100) / 100,
    r2: Math.round(clampNumber(r2, 0, 1) * 100) / 100,
    accuracy: Math.round(clampNumber(100 - mape, 0, 100) * 10) / 10,
  };
}

function buildIndustryTrendSeries(stages, articleSignals) {
  if (!articleSignals.length) return [];
  const signalYears = articleSignals.map((signal) => yearFromDate(signal.article.publishedAt));
  const currentYear = signalYears.reduce((latest, year) => Math.max(latest, year), 2026);
  const startYear = signalYears.reduce((first, year) => Math.min(first, year), currentYear);
  const yearlyScores = new Map();
  const yearlySentiment = new Map();

  for (let year = startYear; year <= currentYear; year += 1) {
    yearlyScores.set(year, { score: 0, count: 0 });
    yearlySentiment.set(year, { positive: 0, neutral: 0, negative: 0 });
  }

  articleSignals.forEach((signal) => {
    const year = clampNumber(yearFromDate(signal.article.publishedAt), startYear, currentYear);
    const current = yearlyScores.get(year) ?? { score: 0, count: 0 };
    yearlyScores.set(year, {
      score: current.score + signal.score,
      count: current.count + 1,
    });

    const sentiment = yearlySentiment.get(year) ?? { positive: 0, neutral: 0, negative: 0 };
    const text = `${signal.article.title} ${signal.article.summary}`;
    if (/(获批|发布|增长|加快|推进|合作|创新|建设|突破|启动)/.test(text)) {
      sentiment.positive += 1;
    } else if (/(风险|下降|不足|短板|整改|困难|压力)/.test(text)) {
      sentiment.negative += 1;
    } else {
      sentiment.neutral += 1;
    }
    yearlySentiment.set(year, sentiment);
  });

  const actualYears = Array.from(yearlyScores.entries())
    .filter(([, value]) => value.count > 0)
    .map(([year]) => year)
    .sort((left, right) => left - right);
  const actualValues = actualYears.map((year) => {
    const value = yearlyScores.get(year) ?? { score: 0, count: 0 };
    return Math.round((Math.sqrt(value.score) * 16 + value.count * 2.4) * 10) / 10;
  });
  const actualPoints = actualYears.map((year, index) => ({ year, value: actualValues[index] }));
  const fit = linearFit(actualPoints);
  const meanPositiveGrowth = stages.reduce(
    (total, stage) => total + Math.max(stage.growthRate, 0),
    0,
  ) / Math.max(stages.length, 1);
  const fallbackSlope = actualValues.length >= 2
    ? (actualValues.at(-1) - actualValues[0]) / Math.max(actualValues.length - 1, 1)
    : Math.max(4, (actualValues[0] ?? 80) * 0.06);
  const slope = clampNumber(fit?.slope ?? fallbackSlope, -18, 42) + Math.min(meanPositiveGrowth / 100, 5);

  const trendSeries = actualYears.map((year, index) => {
    const sentiment = yearlySentiment.get(year) ?? { positive: 0, neutral: 0, negative: 0 };
    const total = Math.max(sentiment.positive + sentiment.neutral + sentiment.negative, 1);
    return {
      year,
      actual: actualValues[index],
      sentimentPositive: Math.round((sentiment.positive / total) * 100),
      sentimentNeutral: Math.round((sentiment.neutral / total) * 100),
      sentimentNegative: Math.round((sentiment.negative / total) * 100),
    };
  });

  for (let year = currentYear + 1; year <= 2030; year += 1) {
    const index = year - currentYear;
    const predicted = Math.round(Math.max(0, (actualValues.at(-1) ?? 0) + slope * index) * 10) / 10;
    trendSeries.push({
      year,
      predicted,
      sentimentPositive: trendSeries.at(-1)?.sentimentPositive ?? 0,
      sentimentNeutral: trendSeries.at(-1)?.sentimentNeutral ?? 24,
      sentimentNegative: Math.min(12, trendSeries.at(-1)?.sentimentNegative ?? 4),
    });
  }

  return trendSeries;
}

function buildIndustryDashboard(articleSignals, stages, phases, evidenceArticles) {
  const baseYear = articleSignals.reduce((year, signal) => Math.max(year, yearFromDate(signal.article.publishedAt)), 2026);
  const trendSeries = buildIndustryTrendSeries(stages, articleSignals);
  const actualCurrent = trendSeries.find((point) => point.year === baseYear)?.actual
    ?? trendSeries.filter((point) => typeof point.actual === "number").at(-1)?.actual
    ?? Math.round((stages.reduce((total, stage) => total + stage.heatScore, 0) + evidenceArticles.length * 4) * 10) / 10;
  const forecastScale = trendSeries.find((point) => point.year === 2030)?.predicted ?? Math.round(actualCurrent * 1.31 * 10) / 10;
  const totalHeat = stages.reduce((total, stage) => total + stage.heatScore, 0);
  const totalEvidence = Math.max(evidenceArticles.length, 1);
  const averageConfidence = Math.round(stages.reduce((total, stage) => total + stage.confidence, 0) / Math.max(stages.length, 1));
  const regionalHits = new Map();

  articleSignals.forEach(({ article }) => {
    const regionIds = resolveArticleRegionIds(article);
    regionIds.forEach((regionId) => {
      if (regionId && regionId !== guangxiProvince.id) {
        const label = guangxiRegionLabelById[regionId] ?? regionId;
        const current = regionalHits.get(regionId) ?? { regionId, region: label, value: 0 };
        current.value += 1;
        regionalHits.set(regionId, current);
      }
    });
  });

  const regionDistribution = [...regionalHits.values()]
    .sort((left, right) => right.value - left.value)
    .slice(0, 5)
    .map((item) => ({ ...item }));

  const phaseTotal = phases.reduce((total, phase) => total + phase.heatScore + phase.evidenceCount, 0) || 1;
  const healthIndex = !articleSignals.length ? 0 : Math.round(clampNumber(averageConfidence * 0.58 + totalEvidence * 0.5 + totalHeat / Math.max(stages.length, 1) * 0.28, 62, 96) * 10) / 10;
  const cagr = actualCurrent === 0 ? 0 : Math.round((Math.pow(forecastScale / Math.max(actualCurrent, 1), 1 / Math.max(2030 - baseYear, 1)) - 1) * 1000) / 10;
  const driverSeeds = [
    {
      labelZh: "政策反馈强度",
      labelEn: "Policy feedback",
      stageIds: ["policy-path", "factor-response", "benefit-evaluation"],
    },
    {
      labelZh: "技术与装备热度",
      labelEn: "Technology and equipment",
      stageIds: ["core-hardware", "base-software", "spatial-processing"],
    },
    {
      labelZh: "平台数据能力",
      labelEn: "Platform and data",
      stageIds: ["base-data", "spatiotemporal-platform"],
    },
    {
      labelZh: "行业需求牵引",
      labelEn: "Industry demand",
      stageIds: ["government-applications", "industrial-applications", "low-altitude-economy"],
    },
    {
      labelZh: "跨境协同信号",
      labelEn: "Cross-border signal",
      stageIds: ["asean-cross-border"],
    },
    {
      labelZh: "风险约束信号",
      labelEn: "Risk constraints",
      stageIds: stages.filter((stage) => stage.riskSignals.length > 0).map((stage) => stage.id),
    },
  ].map((item) => {
    const selected = stages.filter((stage) => item.stageIds.includes(stage.id));
    const raw = selected.reduce(
      (total, stage) => total + stage.heatScore + stage.evidenceCount * 2 + Math.max(stage.growthRate, 0) * 0.15 + stage.riskSignals.length * 5,
      0,
    );
    return { ...item, raw };
  });
  const driverTotal = driverSeeds.reduce((total, item) => total + item.raw, 0) || 1;
  const driverWeights = driverSeeds.map((item) => ({
    labelZh: item.labelZh,
    labelEn: item.labelEn,
    weight: Math.round((item.raw / driverTotal) * 100) / 100,
  }));
  const scoredImpactEvents = [
    ...evidenceArticles
      .map((article) => {
      const matchedStages = stages.filter((stage) => article.stageIds.includes(stage.id));
      const stageScore = matchedStages.reduce(
        (total, stage) => total + stage.heatScore * 0.0045 + stage.confidence * 0.0035 + Math.min(stage.evidenceCount / 30, 1) * 0.2,
        0,
      ) / Math.max(matchedStages.length, 1);
      return {
        title: article.title,
        impactScore: Math.round(clampNumber(stageScore, 0.35, 0.98) * 100) / 100,
        article,
      };
    })
      .reduce((events, item) => {
        const key = normalizeTitleKey(item.title);
        const current = events.get(key);
        if (!current || item.impactScore > current.impactScore) {
          events.set(key, item);
        }
        return events;
      }, new Map())
      .values(),
  ];
  const impactSourceEvents = scoredImpactEvents.some((item) => isGuangxiIndustryArticle(item.article))
    ? scoredImpactEvents.filter((item) => isGuangxiIndustryArticle(item.article))
    : scoredImpactEvents;
  const impactEvents = impactSourceEvents
    .sort((left, right) => right.impactScore - left.impactScore)
    .slice(0, 5)
    .map(({ article: _article, ...item }) => item);
  const actualPoints = trendSeries
    .filter((point) => typeof point.actual === "number")
    .map((point) => ({ year: point.year, value: point.actual }));
  const evaluation = buildTrendBacktest(actualPoints);
  const phaseShares = phases.map((phase) => ({
    phase: phase.phase,
    labelZh: phase.labelZh,
    labelEn: phase.labelEn,
    percent: Math.round(((phase.heatScore + phase.evidenceCount) / phaseTotal) * 1000) / 10,
  }));
  const phaseShareDelta = Math.round((100 - phaseShares.reduce((total, phase) => total + phase.percent, 0)) * 10) / 10;
  if (articleSignals.length && phaseShares.length && phaseShareDelta !== 0) {
    phaseShares[phaseShares.length - 1] = {
      ...phaseShares[phaseShares.length - 1],
      percent: Math.round((phaseShares[phaseShares.length - 1].percent + phaseShareDelta) * 10) / 10,
    };
  }

  return {
    baseYear,
    forecastEndYear: 2030,
    scaleAmount: Math.round(actualCurrent * 10) / 10,
    forecastScaleAmount: Math.round(forecastScale * 10) / 10,
    enterpriseCount: articleSignals.length,
    employeeCount: evidenceArticles.length,
    coveredCities: regionalHits.size,
    coveredDistricts: stages.length,
    cagr,
    healthIndex,
    evaluation,
    trendSeries,
    driverWeights: articleSignals.length ? driverWeights : [],
    impactEvents,
    regionDistribution,
    phaseShares,
  };
}

export function buildIndustryChainDataset(articles) {
  const now = new Date().toISOString();
  const sortedArticles = [...articles].sort((left, right) => right.publishedAt.localeCompare(left.publishedAt) || left.id.localeCompare(right.id));
  const latestDate = sortedArticles[0]?.publishedAt ?? now;
  const scoresByArticle = new Map();
  const evidenceRanks = new Map(articles.map((article) => [article.id, industryEvidenceRank(article)]));
  const evidenceMap = new Map();

  const stageDrafts = industryChainBlueprint.map((stage) => {
    const matches = [
      ...sortedArticles
      .map((article) => {
        const match = scoreIndustryArticle(article, stage);
        return {
          article,
          score: match.score,
          matchedTerms: match.matchedTerms,
        };
      })
      .filter((match) => match.score >= 5)
      .sort(
        (left, right) =>
          right.score - left.score ||
          evidenceRanks.get(right.article.id) - evidenceRanks.get(left.article.id) ||
          right.article.publishedAt.localeCompare(left.article.publishedAt),
      )
      .reduce((deduped, match) => {
        const key = industryEvidenceKey(match.article);
        if (!deduped.has(key)) {
          deduped.set(key, match);
        }
        return deduped;
      }, new Map())
      .values(),
    ];

    const articleIds = unique(matches.map((match) => match.article.id));
    for (const { article, score } of matches) {
      const scores = scoresByArticle.get(article.id) ?? [];
      scores.push({ stageId: stage.id, score });
      scoresByArticle.set(article.id, scores);
    }
    matches.slice(0, 10).forEach((match) => {
      const evidenceKey = industryEvidenceKey(match.article);
      evidenceMap.set(evidenceKey, mergeIndustryEvidenceArticle(evidenceMap.get(evidenceKey), match.article, stage.id));
    });

    const recentScore = matches
      .filter((match) => daysBetween(match.article.publishedAt, latestDate) <= 120)
      .reduce((total, match) => total + match.score, 0);
    const previousScore = matches
      .filter((match) => {
        const days = daysBetween(match.article.publishedAt, latestDate);
        return days > 120 && days <= 365;
      })
      .reduce((total, match) => total + match.score, 0);
    const totalScore = matches.reduce((total, match) => total + match.score, 0);
    const rawHeatScore = totalScore * 2.8 + articleIds.length * 4;
    const growthRate = Math.round(((recentScore + 1) / (previousScore + 1) - 1) * 100);
    const confidence = !matches.length ? 0 : Math.round(clampNumber(articleIds.length * 2.1 + matches.length * 0.8 + Math.sqrt(totalScore + 1) * 5.2, 12, 96));
    const trend = trendFromScores(recentScore, previousScore, confidence);
    const opportunitySignals = collectSignalTerms(matches, stage.keywords, 4);
    const riskSignals = trend === "risk_watch"
      ? unique(["证据回落", ...stage.keywords.filter((term) => !opportunitySignals.includes(term)).slice(0, 2)])
      : articleIds.length <= 1
        ? ["证据样本偏少"]
        : [];

    return {
      ...stage,
      articleIds,
      rawHeatScore,
      growthRate,
      evidenceCount: articleIds.length,
      confidence,
      trend,
      opportunitySignals,
      riskSignals,
    };
  });
  const nonzeroRawHeat = stageDrafts.map((stage) => stage.rawHeatScore).filter((value) => value > 0);
  const minRawHeat = Math.min(...nonzeroRawHeat, 0);
  const maxRawHeat = Math.max(...nonzeroRawHeat, 1);
  const rawSpan = Math.max(maxRawHeat - minRawHeat, 1);
  const stages = stageDrafts.map(({ rawHeatScore, ...stage }) => ({
    ...stage,
    heatScore: stage.evidenceCount
      ? Math.round(clampNumber(32 + ((rawHeatScore - minRawHeat) / rawSpan) * 68, 10, 100))
      : 0,
  }));

  const phases = industryChainPhases.map((phase) => {
    const phaseStages = stages.filter((stage) => stage.phase === phase.phase);
    const heatScore = Math.round(phaseStages.reduce((total, stage) => total + stage.heatScore, 0) / Math.max(phaseStages.length, 1));
    const evidenceCount = unique(phaseStages.flatMap((stage) => stage.articleIds)).length;
    const trendPriority = ["rising", "stable", "adjusting", "risk_watch"];
    const trend = phaseStages
      .slice()
      .sort((left, right) => trendPriority.indexOf(left.trend) - trendPriority.indexOf(right.trend))[0]?.trend ?? "stable";

    return {
      ...phase,
      heatScore,
      evidenceCount,
      trend,
      stageIds: phaseStages.map((stage) => stage.id),
    };
  });

  const evidenceArticles = [...evidenceMap.values()]
    .filter((article) => !isGenericIndustryTitle(article))
    .sort((left, right) => right.publishedAt.localeCompare(left.publishedAt))
    .slice(0, 36)
    .map((article) => ({
      id: article.id,
      slug: article.slug,
      title: article.title,
      sourceName: article.sourceName,
      publishedAt: article.publishedAt,
      summary: article.summary,
      category: article.category,
      stageIds: article.stageIds,
    }));
  const strongestStage = stages.filter((stage) => stage.evidenceCount > 0).sort((left, right) => right.heatScore - left.heatScore)[0];
  const leadingTrendStage = stages
    .filter((stage) => stage.evidenceCount > 0)
    .sort((left, right) => right.growthRate - left.growthRate || right.heatScore - left.heatScore)[0];
  const averageConfidence = Math.round(stages.reduce((total, stage) => total + stage.confidence, 0) / Math.max(stages.length, 1));

  const confidenceByStage = new Map(stages.map((stage) => [stage.id, stage.confidence]));
  const signals = sortedArticles.filter((article) => scoresByArticle.has(article.id)).map((article) => ({
    article,
    score: scoresByArticle.get(article.id).reduce(
      (sum, match) => sum + match.score * (1 + confidenceByStage.get(match.stageId) / 220), 0,
    ),
  }));

  return {
    updatedAt: now,
    summary: {
      totalStages: stages.length,
      totalEvidenceArticles: evidenceArticles.length,
      averageConfidence,
      strongestStageId: strongestStage?.id ?? "",
      leadingTrendStageId: leadingTrendStage?.id ?? "",
    },
    phases,
    stages,
    forecast: buildIndustryForecast(stages, signals.length, now),
    dashboard: buildIndustryDashboard(signals, stages, phases, evidenceArticles),
    evidenceArticles,
  };
}
