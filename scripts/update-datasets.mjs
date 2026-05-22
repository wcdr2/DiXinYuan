import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { graphResearchBase } from "../datasets/seed/graph-research-base.mjs";
import {
  beibuGulfTheme,
  guangxiCityProfiles,
  guangxiProvince,
  guangxiRegionLabelById,
  guangxiRegionNameToId,
  guangxiRegionScopes,
  guangxiRegionSearchTerms,
} from "../datasets/seed/guangxi-regions-base.mjs";
import { guangxiMapBase } from "../datasets/seed/map-region-base.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const configDir = path.join(rootDir, "datasets", "config");
const seedDir = path.join(rootDir, "datasets", "seed");
const generatedDir = path.join(rootDir, "datasets", "generated");

const DEFAULT_TIMEOUT_MS = 12000;
const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) CodexCrawler/1.0 Safari/537.36";

const zhStopwords = new Set([
  "广西",
  "推进",
  "能力",
  "应用",
  "相关",
  "工作",
  "领域",
  "发展",
  "建设",
  "服务",
  "持续",
  "成为",
  "年度",
  "重点",
  "围绕",
]);

const enStopwords = new Set([
  "the",
  "and",
  "for",
  "with",
  "from",
  "into",
  "work",
  "support",
  "services",
  "service",
  "driven",
  "continue",
  "continues",
]);

const domainPhrases = [
  "地球信息科学",
  "地理信息",
  "实景三维",
  "低空经济",
  "低空遥感",
  "北斗应用",
  "海洋地理信息",
  "遥感",
  "灾害监测",
  "调查监测",
  "智能测绘",
  "时空信息",
  "时空智能",
  "自然资源数字化",
  "数字孪生",
  "智慧城市",
  "GeoAI",
  "geospatial",
  "digital twin",
  "remote sensing",
  "Earth observation",
  "satellite",
  "测绘",
  "空间智能",
  "北斗",
];

const categoryHints = {
  policy: ["政策", "部署", "行动", "工作要点", "monitoring", "survey", "public service"],
  enterprise: ["企业", "产业园", "platform", "enterprise", "industry", "供给"],
  technology: ["技术", "遥感", "digital twin", "GeoAI", "智能测绘", "空间智能"],
};
const guangxiRegionIdSet = new Set(guangxiRegionScopes.map((scope) => scope.id));
const guangxiRegionEntries = Object.entries(guangxiRegionNameToId).sort((left, right) => right[0].length - left[0].length);
const beibuThemeTerms = [beibuGulfTheme.labelZh, ...(beibuGulfTheme.aliases ?? [])];

const coverThemes = [
  "teal-grid",
  "deep-ocean",
  "satellite-night",
  "copper-lines",
  "emerald-topo",
  "marine-signal",
  "navy-pulse",
  "aurora-mesh",
  "polar-orbit",
  "lagoon-grid",
  "graphite-shore",
  "scholar-blueprint",
];

const noisePatterns = [
  /\.css(?:\?|$)/i,
  /\.js(?:\?|$)/i,
  /\.png(?:\?|$)/i,
  /\.jpe?g(?:\?|$)/i,
  /\.svg(?:\?|$)/i,
  /\.gif(?:\?|$)/i,
  /mailto:/i,
  /javascript:/i,
  /#$/,
  /\/index(?:\.s?html)?$/i,
  /\/list[_-]/i,
  /\/lists\/index\//i,
  /\/content\/index\//i,
  /\/search/i,
  /\/login/i,
  /\/download/i,
];

const detailUrlPatterns = [
  /\/detail\/\d+\.html$/i,
  /\/content\/id\/\d+\.html$/i,
  /\/info\/\d+\/\d+\.htm$/i,
  /\/a\/news\/\d+_\d+\.html$/i,
  /\/announcement\//i,
  /\/blog-article\//i,
  /\/Applications\/Observing_the_Earth\/.+/i,
  /\/dtxw\/.+t\d+_\d+\.html$/i,
  /\/t\d+\.(?:s?html)$/i,
];

const listLikeUrlPatterns = [
  /\/list(?:[_/-]|$)/i,
  /\/lists\/index\//i,
  /\/content\/index\//i,
  /\/news\/list_/i,
  /\/xyxw\.htm$/i,
  /\/Applications\/Observing_the_Earth$/i,
  /\/zfwj\/zxwj\/?$/i,
  /\/xwzx\/?$/i,
];

const blockedKeywordTerms = new Set([
  "热点新闻",
  "近日",
  "详细内容",
  "点击查看",
  "更多内容",
  "月份例行新闻发布",
  "例行新闻发布会",
  "能力提升",
  "服务能力",
  "平台能力",
  "创新研究院",
  "信息创新研究院",
  "中国科学院",
  "data",
]);
const requiredSummaryTerms = [
  "地球信息科学",
  "遥感",
  "测绘",
  "GIS",
  "北斗",
  "空天信息",
  "实景三维",
  "时空智能",
  "自然资源数字化",
  "低空遥感",
  "数字孪生",
  "智慧城市",
];
const requiredTermAliases = new Map([
  ["地球信息科学", ["地球信息科学", "geoinformatics", "earth information science", "geographic information science"]],
  ["遥感", ["遥感", "remote sensing", "earth observation", "earth observing", "卫星遥感", "satellite imagery", "satellite image", "landsat", "sentinel", "copernicus", "synthetic aperture radar", "sar"]],
  ["测绘", ["测绘", "surveying", "mapping", "mapped", "maps", "geomatics", "geodesy", "cartography"]],
  ["GIS", ["GIS", "地理信息系统", "geospatial", "spatial data", "spatial analysis", "location intelligence", "location data", "interactive map", "web mapping", "web gis", "mobile gis", "arcgis", "qgis"]],
  ["北斗", ["北斗", "beidou", "bds", "卫星导航", "导航定位", "高精度定位"]],
  ["空天信息", ["空天信息", "aerospace information", "space information", "space-based information", "space data", "satellite", "space technology"]],
  ["实景三维", ["实景三维", "3d reality", "reality mesh", "三维建模", "三维模型", "倾斜摄影", "点云", "lidar", "激光雷达"]],
  ["时空智能", ["时空智能", "spatiotemporal intelligence", "spatial-temporal intelligence", "空间智能", "地理空间智能", "geoai", "时空数据", "空间数据"]],
  ["自然资源数字化", ["自然资源数字化", "自然资源", "natural resources", "国土空间", "调查监测"]],
  ["低空遥感", ["低空遥感", "低空", "无人机遥感", "uav remote sensing", "航测", "航空摄影", "photogrammetry"]],
  ["数字孪生", ["数字孪生", "digital twin", "城市信息模型", "cim"]],
  ["智慧城市", ["智慧城市", "smart city", "smart cities"]],
]);

const blockedOriginalHosts = new Set(["gzw.gxzf.gov.cn", "gxt.gxzf.gov.cn"]);

const mapKeywordStopwords = new Set([
  "广西",
  "全国",
  "北部湾",
  "地球信息",
  "空间信息",
  "产业发展",
  "研究门户",
  "专题地图",
  "服务能力",
  "能力提升",
]);

const mapModeColors = {
  all: ["#283e67", "#3f7fa8", "#51a9c7", "#6ce5f1"],
  enterprise: ["#263d64", "#4d8ddb", "#7abfff", "#a5dbff"],
  technology: ["#26485e", "#3d8d96", "#5fcdbf", "#96efd9"],
  policy: ["#3f3a2e", "#8a7751", "#c6ae70", "#ecd79d"],
};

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

async function readJson(filePath) {
  const content = await readFile(filePath, "utf8");
  return JSON.parse(content.replace(/^\uFEFF/, ""));
}

async function readEnv(filePath) {
  try {
    const content = await readFile(filePath, "utf8");
    return Object.fromEntries(
      content
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith("#") && line.includes("="))
        .map((line) => {
          const index = line.indexOf("=");
          let value = line.slice(index + 1);
          if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
            value = value.slice(1, -1);
          }
          return [line.slice(0, index), value];
        }),
    );
  } catch {
    return {};
  }
}

async function datasource() {
  const env = {
    ...(await readEnv(path.join(rootDir, ".env.example"))),
    ...(await readEnv(path.join(rootDir, ".env.local"))),
    ...process.env,
  };
  const url = env.SPRING_DATASOURCE_URL || "jdbc:mysql://localhost:3306/gx_geo_news";
  const match = url.match(/jdbc:mysql:\/\/([^:/?]+)(?::(\d+))?\/([^?]+)/);
  if (!match) return null;
  return {
    host: match[1],
    port: match[2] ? Number(match[2]) : 3306,
    database: match[3],
    user: env.SPRING_DATASOURCE_USERNAME || "root",
    password: env.SPRING_DATASOURCE_PASSWORD || "",
    charset: "utf8mb4",
  };
}

function cleanWhitespace(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function stripTags(value) {
  return cleanWhitespace(String(value ?? "").replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " "));
}

function decodeHtmlEntities(value) {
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

const templateArtifactPattern = /(?:title|content|time)_(?:value|vaule)|['"`]\s*\+\s*[a-z_]{2,}\s*\+\s*['"`]?|\[\s*['"`]?\s*\+\s*[a-z_]{2,}\s*\+\s*['"`]?\s*\]/i;

function stripTemplateArtifacts(value) {
  return String(value ?? "")
    .replace(/\[\s*['"`]?\s*\+\s*[a-z_]{2,}\s*\+\s*['"`]?\s*\]/gi, " ")
    .replace(/['"`]?\s*\+\s*[a-z_]{2,}\s*\+\s*['"`]?/gi, " ")
    .replace(/\b(?:title|content|time)_(?:value|vaule)\b/gi, " ");
}

function hasTemplateArtifacts(value) {
  return templateArtifactPattern.test(String(value ?? ""));
}

function sanitizeArticleText(value) {
  const noTemplate = stripTemplateArtifacts(value);
  return cleanWhitespace(decodeHtmlEntities(stripTags(noTemplate)));
}

function slugify(value) {
  return cleanWhitespace(value)
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

function parseJsonList(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.map(String).filter(Boolean);
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : [];
  } catch {
    return [];
  }
}

function splitKeywords(value) {
  return unique(
    sanitizeArticleText(value)
      .split(/[;,\uFF0C\u3001|]/)
      .map((item) => cleanWhitespace(item))
      .filter(
        (item) =>
          item.length >= 2 &&
          item.length <= 24 &&
          !hasTemplateArtifacts(item) &&
          !blockedKeywordTerms.has(item) &&
          !blockedKeywordTerms.has(item.toLowerCase()),
      ),
  );
}

function createArticleId(sourceId, originalUrl, title) {
  return createHash("sha1")
    .update(`${sourceId}::${originalUrl || title}`)
    .digest("hex")
    .slice(0, 16);
}

function toAbsoluteUrl(rawUrl, baseUrl) {
  if (!rawUrl) {
    return null;
  }

  try {
    return new URL(rawUrl, baseUrl).toString();
  } catch {
    return null;
  }
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function cleanTitle(rawTitle, sourceName) {
  let title = sanitizeArticleText(rawTitle);
  if (!title) {
    return "";
  }

  const escapedSource = escapeRegExp(sourceName);
  title = title.replace(new RegExp("\\s*[-|_].*" + escapedSource + ".*$", "i"), "");
  title = title.replace(/\s*[-|_].*$/, "");
  title = cleanWhitespace(title);

  if (!title || hasTemplateArtifacts(title)) {
    return "";
  }

  return title;
}

function cleanSummaryText(value) {
  const summary = sanitizeArticleText(value).slice(0, 260);
  if (!summary || summary.length < 12 || hasTemplateArtifacts(summary)) {
    return "";
  }

  if (!/[A-Za-z0-9\u4e00-\u9fa5]/.test(summary)) {
    return "";
  }

  return summary;
}

function containsTerm(text, term) {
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

function hasRequiredSummaryTerm(summary) {
  return requiredSummaryTerms.some((term) => String(summary ?? "").includes(term));
}

function requiredSummaryTermFor(title, summary, keywords = []) {
  const text = `${title ?? ""} ${summary ?? ""} ${keywords.join(" ")}`;
  for (const term of requiredSummaryTerms) {
    const aliases = requiredTermAliases.get(term) ?? [term];
    if (aliases.some((alias) => containsTerm(text, alias))) {
      return term;
    }
  }
  return "";
}

function ensureRequiredSummaryTerm(summary, title, keywords = []) {
  return summary;
}

function pickFirst(...values) {
  return values.find((value) => cleanWhitespace(value));
}

function pickFirstSanitized(...values) {
  for (const value of values) {
    const cleaned = cleanSummaryText(value);
    if (cleaned) {
      return cleaned;
    }
  }

  return "";
}

function getMetaContent(html, names) {
  for (const name of names) {
    const patterns = [
      new RegExp(`<meta[^>]+name=["']${escapeRegExp(name)}["'][^>]+content=["']([^"']*)["']`, "i"),
      new RegExp(`<meta[^>]+property=["']${escapeRegExp(name)}["'][^>]+content=["']([^"']*)["']`, "i"),
      new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+name=["']${escapeRegExp(name)}["']`, "i"),
      new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+property=["']${escapeRegExp(name)}["']`, "i"),
    ];

    for (const pattern of patterns) {
      const matched = html.match(pattern)?.[1];
      if (matched) {
        return cleanWhitespace(decodeHtmlEntities(matched));
      }
    }
  }

  return "";
}

function extractParagraphs(html) {
  return unique(
    [...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)]
      .map((match) => decodeHtmlEntities(stripTags(match[1])))
      .filter((paragraph) => paragraph.length >= 40),
  );
}

function parsePublishedAt(value, language) {
  const input = cleanWhitespace(value);
  if (!input) {
    return null;
  }

  const withTime = input.match(/(20\d{2})[-\/.年](\d{1,2})[-\/.月](\d{1,2})(?:[日\sT]+(\d{1,2})(?::(\d{1,2}))?)?/);
  if (withTime) {
    const [, year, month, day, hour = "00", minute = "00"] = withTime;
    const offset = language === "en" ? "+00:00" : "+08:00";
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}T${hour.padStart(2, "0")}:${minute.padStart(2, "0")}:00${offset}`;
  }

  const slashFormat = input.match(/(\d{1,2})\/(\d{1,2})\/(20\d{2})/);
  if (slashFormat) {
    const [, day, month, year] = slashFormat;
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}T00:00:00+00:00`;
  }

  const parsed = new Date(input);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString();
  }

  return null;
}

function classifyArticle(article) {
  if (article.category) {
    return article.category;
  }

  const text = `${article.title} ${article.summary}`.toLowerCase();
  let matchedCategory = "technology";
  let matchedScore = -1;

  for (const [category, hints] of Object.entries(categoryHints)) {
    const score = hints.reduce(
      (count, hint) => count + (text.includes(hint.toLowerCase()) ? 1 : 0),
      0,
    );
    if (score > matchedScore) {
      matchedCategory = category;
      matchedScore = score;
    }
  }

  return matchedCategory;
}

function detectGuangxi(article) {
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

function articleTextForMatching(article) {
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

function resolveArticleRegionIds(article, entityLookup = new Map()) {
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

function resolveArticleRegionTags(article, entityLookup = new Map()) {
  const regionIds = resolveArticleRegionIds(article, entityLookup);
  if (regionIds.size === 0) {
    return ["全国"];
  }

  return unique(
    [...regionIds]
      .map((regionId) => guangxiRegionLabelById[regionId])
      .filter(Boolean),
  );
}

function normalizeKeywordTerm(value) {
  const normalizedSource = cleanWhitespace(String(value ?? ""))
    .replace(/^[—-]+|[—-]+$/g, "")
    .replace(/[：:，,。；;、]+$/g, "");
  const term = /^[A-Za-z][A-Za-zs-]+$/.test(normalizedSource)
    ? normalizedSource.toLowerCase()
    : normalizedSource;

  if (!term || blockedKeywordTerms.has(term) || term.length < 2 || term.length > 24) {
    return "";
  }

  return term;
}

function extractKeywordCandidates(article, baseEntities) {
  const bag = new Map();
  const fullText = articleTextForMatching(article);
  const pushTerm = (term, weight = 1) => {
    const normalized = normalizeKeywordTerm(term);
    if (!normalized) {
      return;
    }
    bag.set(normalized, (bag.get(normalized) ?? 0) + weight);
  };

  (article.keywords ?? []).forEach((keyword) => {
    pushTerm(keyword, 4);
  });

  baseEntities.forEach((entity) => {
    const candidates = [entity.name, ...(entity.aliases ?? [])];
    if (candidates.some((candidate) => fullText.includes(candidate))) {
      pushTerm(entity.name, 3);
    }
  });

  domainPhrases.forEach((phrase) => {
    if (fullText.toLowerCase().includes(phrase.toLowerCase())) {
      pushTerm(phrase, 2);
    }
  });

  decodeHtmlEntities(article.title ?? "")
    .split(/[：:，,、|｜]/)
    .map((part) => cleanWhitespace(part))
    .filter((part) => part.length >= 3 && part.length <= 18)
    .forEach((part) => pushTerm(part, 1));

  const enParts = fullText.match(/[A-Za-z][A-Za-z-]{2,}/g) ?? [];
  enParts.forEach((token) => {
    const normalized = token.toLowerCase();
    if (!enStopwords.has(normalized)) {
      pushTerm(token, 1);
    }
  });

  return [...bag.entries()]
    .sort((left, right) => right[1] - left[1])
    .map(([term]) => term)
    .slice(0, 10);
}

function resolveEntities(article, baseEntities) {
  const text = articleTextForMatching(article);
  const validIds = new Set(baseEntities.map((entity) => entity.id));
  const matched = new Set((article.entityIds ?? []).filter((entityId) => validIds.has(entityId)));

  baseEntities.forEach((entity) => {
    const candidates = [entity.name, ...(entity.aliases ?? [])];
    if (candidates.some((candidate) => text.includes(candidate))) {
      matched.add(entity.id);
    }
  });

  return [...matched];
}

function isBlockedOriginalUrl(value) {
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

function isSpecificSourceUrl(originalUrl, sourceUrl) {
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

function isDetailLikeUrl(value) {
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

function scoreSourceTarget(candidateUrl, sourceUrl) {
  if (!candidateUrl || !isSpecificSourceUrl(candidateUrl, sourceUrl)) {
    return -100;
  }

  try {
    const candidate = new URL(candidateUrl);
    const currentPath = candidate.pathname.replace(/\/+$/, "") || "/";
    let score = currentPath.split("/").filter(Boolean).length;

    if (detailUrlPatterns.some((pattern) => pattern.test(currentPath))) {
      score += 10;
    }

    if (listLikeUrlPatterns.some((pattern) => pattern.test(currentPath))) {
      score -= 8;
    }

    if (candidate.search) {
      score += 1;
    }

    if (sourceUrl && candidate.origin === new URL(sourceUrl).origin) {
      score += 2;
    }

    return score;
  } catch {
    return -100;
  }
}

function getSourceTarget(source) {
  const candidates = unique([
    ...(source?.crawlRule?.fallbackEntryUrls ?? []),
    source?.crawlRule?.entryUrl,
    source?.crawlRule?.apiUrl,
    source?.crawlRule?.feedUrls?.[0],
    source?.siteUrl,
  ]);

  return (
    candidates
      .map((candidateUrl) => ({
        candidateUrl,
        score: scoreSourceTarget(candidateUrl, source?.siteUrl),
      }))
      .sort((left, right) => right.score - left.score)[0]?.candidateUrl ??
    source?.siteUrl ??
    ""
  );
}

function resolveOriginalUrl(article, source) {
  if (
    isSpecificSourceUrl(article.originalUrl, source?.siteUrl ?? article.sourceUrl) &&
    isDetailLikeUrl(article.originalUrl)
  ) {
    return article.originalUrl;
  }

  const sourceTarget = getSourceTarget(source);
  if (
    isSpecificSourceUrl(sourceTarget, source?.siteUrl ?? article.sourceUrl) &&
    isDetailLikeUrl(sourceTarget)
  ) {
    return sourceTarget;
  }

  return source?.siteUrl ?? article.sourceUrl ?? article.originalUrl;
}

function normalizeArticle(article, index, baseEntities, sourceLookup) {
  const source = sourceLookup.get(article.sourceName);
  const entityLookup = new Map(baseEntities.map((entity) => [entity.id, entity]));
  const normalizedTitle = cleanTitle(article.title, source?.name ?? article.sourceName ?? "");
  if (!normalizedTitle) {
    return null;
  }

  let normalizedSummary = pickFirstSanitized(article.summary, normalizedTitle);
  if (!normalizedSummary) {
    return null;
  }

  let normalizedArticle = {
    ...article,
    title: normalizedTitle,
    summary: normalizedSummary,
  };

  const keywords = unique(extractKeywordCandidates(normalizedArticle, baseEntities));
  normalizedSummary = ensureRequiredSummaryTerm(normalizedSummary, normalizedTitle, keywords);
  if (!hasRequiredSummaryTerm(normalizedSummary)) {
    return null;
  }
  normalizedArticle = { ...normalizedArticle, summary: normalizedSummary };
  const entityIds = unique(resolveEntities(normalizedArticle, baseEntities));
  const regionTags = resolveArticleRegionTags({ ...normalizedArticle, entityIds }, entityLookup);
  const category = classifyArticle(normalizedArticle);

  return {
    id: normalizedArticle.id ?? `article-${index + 1}`,
    slug: normalizedArticle.slug ?? slugify(normalizedTitle || `article-${index + 1}`),
    title: normalizedTitle,
    summary: normalizedSummary,
    coverImage: normalizedArticle.coverImage ?? coverThemes[index % coverThemes.length],
    sourceName: normalizedArticle.sourceName,
    sourceUrl: source?.siteUrl ?? normalizedArticle.sourceUrl,
    originalUrl: resolveOriginalUrl(normalizedArticle, source),
    publishedAt: normalizedArticle.publishedAt,
    language: normalizedArticle.language === "en" ? "en" : "zh",
    category,
    keywords,
    regionTags,
    isGuangxiRelated: regionTags.some((tag) => tag !== "全国"),
    entityIds,
  };
}

function normalizeTitleKey(value) {
  return decodeHtmlEntities(cleanWhitespace(value))
    .toLowerCase()
    .replace(/[\s:：,，。、“”"'‘’()（）\[\]【】·•—-]+/g, "");
}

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

function articleQualityScore(article) {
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

function dedupeArticles(articles) {
  const ordered = articles
    .slice()
    .sort((left, right) => articleQualityScore(right) - articleQualityScore(left) || right.publishedAt.localeCompare(left.publishedAt));
  const seenUrls = new Set();
  const seenTitles = new Set();
  const deduped = [];

  for (const article of ordered) {
    const urlKey = `${article.originalUrl || article.title}::${article.sourceName}`;
    const titleKey = `${article.sourceName}::${normalizeTitleKey(article.title)}`;
    if (seenUrls.has(urlKey) || seenTitles.has(titleKey)) {
      continue;
    }

    seenUrls.add(urlKey);
    seenTitles.add(titleKey);
    deduped.push(article);
  }

  return deduped.sort((left, right) => right.publishedAt.localeCompare(left.publishedAt));
}

function buildWordCloud(articles) {
  const byCategory = {
    all: new Map(),
    enterprise: new Map(),
    technology: new Map(),
    policy: new Map(),
  };

  articles.forEach((article) => {
    article.keywords.forEach((keyword) => {
      const targetMaps = [byCategory.all, byCategory[article.category]];
      targetMaps.forEach((map) => {
        const entry = map.get(keyword) ?? {
          term: keyword,
          weight: 0,
          category: "all",
          period: "30d",
          articleIds: new Set(),
        };
        entry.weight += 1 + (article.isGuangxiRelated ? 1 : 0);
        entry.articleIds.add(article.id);
        entry.category = map === byCategory.all ? "all" : article.category;
        map.set(keyword, entry);
      });
    });
  });

  return Object.values(byCategory).flatMap((map) =>
    [...map.values()]
      .sort((left, right) => right.weight - left.weight)
      .slice(0, 20)
      .map((entry) => ({
        term: entry.term,
        weight: entry.weight,
        category: entry.category,
        period: "30d",
        articleCount: entry.articleIds.size,
      })),
  );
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

function buildIndustryForecast(stages, evidenceArticles) {
  const strongest = stages.slice().sort((left, right) => right.heatScore - left.heatScore)[0];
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
      ? `当前新闻证据显示，${strongest.labelZh}是产业链中最活跃的环节；${rising.length ? rising.map((stage) => stage.labelZh).join("、") : "多数链段"}呈现${rising.length ? "上升" : "稳定增强"}趋势。整体判断应结合${evidenceArticles.length}篇证据新闻持续滚动更新。`
      : "当前产业链证据不足，建议先补充新闻数据后再进行趋势研判。",
    summaryEn: strongest
      ? `Current site evidence shows ${strongest.labelEn} as the most active stage. ${rising.length ? rising.map((stage) => stage.labelEn).join(", ") : "Most stages"} show ${rising.length ? "rising" : "steady"} momentum, based on ${evidenceArticles.length} evidence articles.`
      : "Current evidence is too thin for a confident industry-chain forecast.",
    driversZh,
    driversEn,
    risksZh: risksZh.length ? risksZh : ["当前未发现集中风险信号，但仍需关注高端硬件、本地龙头和数据共享机制。"],
    risksEn,
    recommendationsZh,
    recommendationsEn,
    model: "deterministic-fallback",
    generatedAt: new Date().toISOString(),
  };
}

function yearFromDate(value) {
  const year = new Date(value).getFullYear();
  return Number.isFinite(year) ? year : new Date().getFullYear();
}

function buildIndustryArticleSignals(articles, stages) {
  return articles
    .map((article) => {
      const matchedStages = stages
        .map((stage) => {
          const match = scoreIndustryArticle(article, stage);
          return {
            stage,
            score: match.score,
          };
        })
        .filter((match) => match.score >= 5);

      if (!matchedStages.length) {
        return null;
      }

      const score = matchedStages.reduce(
        (total, match) => total + match.score * (1 + match.stage.confidence / 220),
        0,
      );

      return {
        article,
        stageIds: matchedStages.map((match) => match.stage.id),
        score,
      };
    })
    .filter(Boolean);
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
  const signalYears = articleSignals.map((signal) => yearFromDate(signal.article.publishedAt));
  const currentYear = Math.max(2026, ...signalYears);
  const startYear = Math.min(...signalYears, currentYear);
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

function buildIndustryDashboard(articles, stages, phases, evidenceArticles) {
  const baseYear = Math.max(2026, ...evidenceArticles.map((article) => yearFromDate(article.publishedAt)));
  const articleSignals = buildIndustryArticleSignals(articles, stages);
  const industryArticleIds = new Set(articleSignals.map((signal) => signal.article.id));
  const trendSeries = buildIndustryTrendSeries(stages, articleSignals);
  const actualCurrent = trendSeries.find((point) => point.year === baseYear)?.actual
    ?? trendSeries.filter((point) => typeof point.actual === "number").at(-1)?.actual
    ?? Math.round((stages.reduce((total, stage) => total + stage.heatScore, 0) + evidenceArticles.length * 4) * 10) / 10;
  const forecastScale = trendSeries.find((point) => point.year === 2030)?.predicted ?? Math.round(actualCurrent * 1.31 * 10) / 10;
  const totalHeat = stages.reduce((total, stage) => total + stage.heatScore, 0);
  const totalEvidence = Math.max(evidenceArticles.length, 1);
  const averageConfidence = Math.round(stages.reduce((total, stage) => total + stage.confidence, 0) / Math.max(stages.length, 1));
  const regionalHits = new Map();

  articles.forEach((article) => {
    if (!industryArticleIds.has(article.id)) {
      return;
    }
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
  const healthIndex = Math.round(clampNumber(averageConfidence * 0.58 + totalEvidence * 0.5 + totalHeat / Math.max(stages.length, 1) * 0.28, 62, 96) * 10) / 10;
  const cagr = Math.round((Math.pow(forecastScale / Math.max(actualCurrent, 1), 1 / Math.max(2030 - baseYear, 1)) - 1) * 1000) / 10;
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
  if (phaseShares.length && phaseShareDelta !== 0) {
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
    enterpriseCount: industryArticleIds.size,
    employeeCount: evidenceArticles.length,
    coveredCities: regionalHits.size,
    coveredDistricts: stages.length,
    cagr,
    healthIndex,
    evaluation,
    trendSeries,
    driverWeights,
    impactEvents,
    regionDistribution,
    phaseShares,
  };
}

function buildIndustryChainDataset(articles) {
  const now = new Date().toISOString();
  const sortedArticles = [...articles].sort((left, right) => right.publishedAt.localeCompare(left.publishedAt));
  const latestDate = sortedArticles[0]?.publishedAt ?? now;
  const stageArticleIds = new Map();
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
          industryEvidenceRank(right.article) - industryEvidenceRank(left.article) ||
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
    ].slice(0, 30);

    const articleIds = unique(matches.map((match) => match.article.id));
    stageArticleIds.set(stage.id, new Set(articleIds));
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
    const confidence = Math.round(clampNumber(articleIds.length * 2.1 + matches.length * 0.8 + Math.sqrt(totalScore + 1) * 5.2, 12, 96));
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
  const strongestStage = stages.slice().sort((left, right) => right.heatScore - left.heatScore)[0];
  const leadingTrendStage = stages
    .slice()
    .sort((left, right) => right.growthRate - left.growthRate || right.heatScore - left.heatScore)[0];
  const averageConfidence = Math.round(stages.reduce((total, stage) => total + stage.confidence, 0) / Math.max(stages.length, 1));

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
    forecast: buildIndustryForecast(stages, evidenceArticles),
    dashboard: buildIndustryDashboard(sortedArticles, stages, phases, evidenceArticles),
    evidenceArticles,
  };
}

function getEntityTokens(entity) {
  return unique([entity.name, ...(entity.aliases ?? [])].map((term) => normalizeKeywordTerm(term)));
}

function articleMatchesTerms(article, terms) {
  const text = articleTextForMatching(article).toLowerCase();
  return terms.some((term) => term && text.includes(String(term).toLowerCase()));
}

function collectBlueprintEvidence(articles, sourceEntity, targetEntity, extraTerms = []) {
  const sourceTokens = getEntityTokens(sourceEntity);
  const targetTokens = getEntityTokens(targetEntity);

  return unique(
    articles
      .filter((article) => {
        const sourceHit = articleMatchesTerms(article, sourceTokens);
        const targetHit = articleMatchesTerms(article, targetTokens);
        const keywordHit = articleMatchesTerms(article, extraTerms);
        return (sourceHit && targetHit) || (sourceHit && keywordHit) || (targetHit && keywordHit);
      })
      .map((article) => article.id),
  ).slice(0, 6);
}

function toRegionScopeId(value) {
  return guangxiRegionNameToId[String(value ?? "").trim()] ?? "";
}

function inferElementClass(entity) {
  if (entity.elementClass) {
    return entity.elementClass;
  }

  const mapping = {
    policy: "goal",
    enterprise: "subject",
    institution: "subject",
    university: "subject",
    park: "subject",
    project: "activity",
    technology: "activity",
    region: "content",
  };

  return mapping[entity.type] ?? "content";
}

function mergeEntityEvidenceRefs(refs) {
  const seen = new Set();
  return refs.filter((ref) => {
    const key = ref.kind === "article" ? `article:${ref.articleId}` : `research:${ref.id ?? ref.title}:${ref.url ?? ""}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

function mergeBaseEntities(seedEntities, researchEntities) {
  const merged = new Map();
  const applyEntity = (entity, index, isResearch) => {
    const current = merged.get(entity.id) ?? {};
    const defaultRegionId = toRegionScopeId(entity.region);
    const mergedAliases = unique([...(current.aliases ?? []), ...(entity.aliases ?? [])]);
    const mergedTags = unique([...(current.tags ?? []), ...(entity.tags ?? [])]);
    const mergedArticleIds = unique([...(current.relatedArticleIds ?? []), ...(entity.relatedArticleIds ?? [])]);
    const mergedSourceRefs = mergeEntityEvidenceRefs([...(current.sourceRefs ?? []), ...(entity.sourceRefs ?? [])]);
    const mergedRegionIds = unique([
      ...(current.regionIds ?? []),
      ...(entity.regionIds ?? []),
      ...(defaultRegionId ? [defaultRegionId] : []),
    ]);

    merged.set(entity.id, {
      ...current,
      ...entity,
      elementClass: inferElementClass({ ...current, ...entity }),
      subtype: entity.subtype ?? current.subtype ?? entity.type,
      aliases: mergedAliases,
      tags: mergedTags,
      regionIds: mergedRegionIds,
      relatedArticleIds: mergedArticleIds,
      sourceRefs: mergedSourceRefs,
      displayOrder:
        entity.displayOrder ??
        current.displayOrder ??
        (isResearch ? index : index + researchEntities.length + 100),
    });
  };

  seedEntities.forEach((entity, index) => applyEntity(entity, index, false));
  researchEntities.forEach((entity, index) => applyEntity(entity, index, true));
  return [...merged.values()];
}

function uniqueEvidenceRefs(refs) {
  const seen = new Set();
  return refs.filter((ref) => {
    const key = ref.kind === "article" ? `article:${ref.articleId}` : `research:${ref.id ?? ref.title}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

function createArticleEvidenceRefs(articleIds, articleLookup) {
  return articleIds
    .map((articleId) => articleLookup.get(articleId))
    .filter(Boolean)
    .map((article) => ({
      kind: "article",
      articleId: article.id,
      title: article.title,
      sourceLabel: article.sourceName,
      url: article.originalUrl,
      publishedAt: article.publishedAt,
    }));
}

function createResearchEvidenceRefs(researchEvidenceIds, evidenceLookup) {
  return (researchEvidenceIds ?? [])
    .map((evidenceId) => evidenceLookup.get(evidenceId))
    .filter(Boolean)
    .map((evidence) => ({ ...evidence }));
}

function collectGraphEdgeEvidence(articles, articleLookup, evidenceLookup, sourceEntity, targetEntity, blueprint) {
  const evidenceArticleIds = collectBlueprintEvidence(
    articles,
    sourceEntity,
    targetEntity,
    blueprint.keywords ?? [],
  );
  const articleRefs = createArticleEvidenceRefs(evidenceArticleIds, articleLookup);
  const researchRefs = createResearchEvidenceRefs(blueprint.researchEvidenceIds, evidenceLookup);
  const evidenceRefs = uniqueEvidenceRefs([...articleRefs, ...researchRefs]).slice(0, 8);
  const weight =
    evidenceArticleIds.reduce(
      (total, articleId) => total + (articleLookup.get(articleId)?.isGuangxiRelated ? 2 : 1),
      0,
    ) + researchRefs.length;

  return {
    evidenceArticleIds,
    evidenceRefs,
    weight,
  };
}

function buildKnowledgeGraph(articles, baseEntities) {
  const articleLookup = new Map(articles.map((article) => [article.id, article]));
  const evidenceLookup = new Map(
    graphResearchBase.researchEvidence.map((evidence) => [evidence.id, evidence]),
  );
  const entityMap = new Map(baseEntities.map((entity) => [entity.id, { ...entity, relatedArticleIds: [] }]));
  const elementOrder = graphResearchBase.taxonomy.elementClasses.map((item) => item.key);

  articles.forEach((article) => {
    article.entityIds.forEach((entityId) => {
      if (!entityMap.has(entityId)) {
        return;
      }

      const current = entityMap.get(entityId);
      current.relatedArticleIds = unique([...current.relatedArticleIds, article.id]);
      entityMap.set(entityId, current);
    });
  });

  const edges = graphResearchBase.edges
    .map((blueprint) => {
      const sourceEntity = entityMap.get(blueprint.sourceEntityId);
      const targetEntity = entityMap.get(blueprint.targetEntityId);
      if (!sourceEntity || !targetEntity) {
        return null;
      }

      const { evidenceArticleIds, evidenceRefs, weight } = collectGraphEdgeEvidence(
        articles,
        articleLookup,
        evidenceLookup,
        sourceEntity,
        targetEntity,
        blueprint,
      );

      if (evidenceRefs.length === 0) {
        return null;
      }

      return {
        sourceEntityId: blueprint.sourceEntityId,
        targetEntityId: blueprint.targetEntityId,
        relationType: blueprint.relationType,
        viewModes: blueprint.viewModes ?? ["layered"],
        evidenceArticleIds,
        evidenceRefs,
        weight,
      };
    })
    .filter(Boolean)
    .sort(
      (left, right) =>
        right.weight - left.weight ||
        left.sourceEntityId.localeCompare(right.sourceEntityId, "zh-CN") ||
        left.targetEntityId.localeCompare(right.targetEntityId, "zh-CN"),
    );

  edges.forEach((edge) => {
    edge.evidenceArticleIds.forEach((articleId) => {
      const sourceEntity = entityMap.get(edge.sourceEntityId);
      const targetEntity = entityMap.get(edge.targetEntityId);
      if (sourceEntity) {
        sourceEntity.relatedArticleIds = unique([...sourceEntity.relatedArticleIds, articleId]);
        entityMap.set(sourceEntity.id, sourceEntity);
      }
      if (targetEntity) {
        targetEntity.relatedArticleIds = unique([...targetEntity.relatedArticleIds, articleId]);
        entityMap.set(targetEntity.id, targetEntity);
      }
    });
  });

  const edgeEntityIds = new Set(edges.flatMap((edge) => [edge.sourceEntityId, edge.targetEntityId]));
  const entities = [...entityMap.values()]
    .filter((entity) => edgeEntityIds.has(entity.id) || entity.relatedArticleIds.length > 0 || entity.id === "guangxi")
    .sort((left, right) => {
      const leftElement = elementOrder.indexOf(left.elementClass ?? "content");
      const rightElement = elementOrder.indexOf(right.elementClass ?? "content");
      return (
        leftElement - rightElement ||
        (left.displayOrder ?? 9999) - (right.displayOrder ?? 9999) ||
        right.relatedArticleIds.length - left.relatedArticleIds.length ||
        left.name.localeCompare(right.name, "zh-CN")
      );
    });

  return {
    entities,
    edges,
    regionScopes: graphResearchBase.regionScopes,
    taxonomy: graphResearchBase.taxonomy,
    views: {
      layered: {
        columns: graphResearchBase.views.layered.columns.map((column) => ({
          ...column,
          entityIds: entities
            .filter((entity) => entity.elementClass === column.elementClass)
            .map((entity) => entity.id),
        })),
      },
      radial: graphResearchBase.views.radial,
    },
  };
}

function auditKnowledgeGraph(graph) {
  const entityIds = new Set();
  const duplicateEntityIds = [];
  const blankEntityIds = [];
  graph.entities.forEach((entity) => {
    if (!String(entity.name ?? "").trim()) {
      blankEntityIds.push(entity.id);
    }
    if (entityIds.has(entity.id)) {
      duplicateEntityIds.push(entity.id);
    }
    entityIds.add(entity.id);
  });

  const invalidEdges = graph.edges.filter(
    (edge) => !entityIds.has(edge.sourceEntityId) || !entityIds.has(edge.targetEntityId),
  );
  const linkedEntityIds = new Set(graph.edges.flatMap((edge) => [edge.sourceEntityId, edge.targetEntityId]));
  const isolatedEntityIds = graph.entities
    .filter((entity) => entity.id !== guangxiProvince.id && !linkedEntityIds.has(entity.id))
    .map((entity) => entity.id);
  const edgesWithoutEvidence = graph.edges.filter((edge) => (edge.evidenceRefs?.length ?? 0) === 0);
  const cityScopes = (graph.regionScopes ?? []).filter((scope) => scope.spatialScope === "city");
  const missingCityCoverage = cityScopes
    .map((scope) => {
      const cityEntities = graph.entities.filter(
        (entity) => entity.id === scope.id || entity.parentId === scope.id || entity.regionIds?.includes(scope.id),
      );
      const classCount = new Set(cityEntities.map((entity) => entity.elementClass).filter(Boolean)).size;
      return {
        id: scope.id,
        total: cityEntities.length,
        classCount,
      };
    })
    .filter((item) => item.total < 70 || item.classCount < 5);

  const failures = [];
  if (graph.entities.length < 1000) {
    failures.push(`expected at least 1000 graph nodes, got ${graph.entities.length}`);
  }
  if (duplicateEntityIds.length > 0) {
    failures.push(`duplicate entity ids: ${duplicateEntityIds.slice(0, 8).join(", ")}`);
  }
  if (blankEntityIds.length > 0) {
    failures.push(`blank entity names: ${blankEntityIds.slice(0, 8).join(", ")}`);
  }
  if (invalidEdges.length > 0) {
    failures.push(`edges with missing endpoints: ${invalidEdges.length}`);
  }
  if (isolatedEntityIds.length > 0) {
    failures.push(`isolated entities: ${isolatedEntityIds.slice(0, 8).join(", ")}`);
  }
  if (edgesWithoutEvidence.length > 0) {
    failures.push(`edges without evidence: ${edgesWithoutEvidence.length}`);
  }
  if (missingCityCoverage.length > 0) {
    failures.push(
      `city coverage below target: ${missingCityCoverage
        .slice(0, 8)
        .map((item) => `${item.id}:${item.total}/${item.classCount}`)
        .join(", ")}`,
    );
  }

  if (failures.length > 0) {
    throw new Error(`Knowledge graph audit failed: ${failures.join("; ")}`);
  }
}

function normalizeMapKeyword(value) {
  const term = cleanWhitespace(String(value ?? "")).replace(/[：:，,。；;、]+$/g, "");
  if (!term || term.length < 2 || term.length > 24 || hasTemplateArtifacts(term)) {
    return "";
  }
  return term;
}

function getMapMetric(region, mode) {
  return mode === "all" ? region.articleCount : region.categoryCounts[mode];
}

function buildLegendRanges(max, mode) {
  const colors = mapModeColors[mode];
  if (max <= 0) {
    return [
      {
        min: 0,
        max: 0,
        labelZh: "暂无数据",
        labelEn: "No data",
        color: colors[0],
      },
    ];
  }

  const first = Math.max(1, Math.ceil(max * 0.34));
  const second = Math.max(first + 1, Math.ceil(max * 0.67));
  const ranges = [
    {
      min: 0,
      max: 0,
      labelZh: "0",
      labelEn: "0",
      color: colors[0],
    },
    {
      min: 1,
      max: first,
      labelZh: `1-${first} 篇`,
      labelEn: `1-${first}`,
      color: colors[1],
    },
    {
      min: first + 1,
      max: Math.min(second, max),
      labelZh: `${first + 1}-${Math.min(second, max)} 篇`,
      labelEn: `${first + 1}-${Math.min(second, max)}`,
      color: colors[2],
    },
    {
      min: Math.min(second + 1, max),
      max,
      labelZh: `${Math.min(second + 1, max)}-${max} 篇`,
      labelEn: `${Math.min(second + 1, max)}-${max}`,
      color: colors[3],
    },
  ];

  return ranges.filter((range, index, list) => {
    if (range.min > range.max) {
      return false;
    }
    return index === list.findIndex((item) => item.min === range.min && item.max === range.max);
  });
}

function collectRegionKeywords(articles, blockedTerms) {
  const bag = new Map();

  articles.forEach((article) => {
    const weight = article.isGuangxiRelated ? 2 : 1;
    (article.keywords ?? []).forEach((keyword) => {
      const term = normalizeMapKeyword(keyword);
      if (!term || blockedTerms.has(term) || blockedTerms.has(term.toLowerCase()) || mapKeywordStopwords.has(term)) {
        return;
      }
      bag.set(term, (bag.get(term) ?? 0) + weight);
    });
  });

  return [...bag.entries()]
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0], "zh-CN"))
    .map(([term]) => term)
    .slice(0, 8);
}

function inferArticleMapRegionIds(article, cityRegions, entityLookup) {
  const text = articleTextForMatching(article);
  const matched = resolveArticleRegionIds(article, entityLookup);
  matched.delete(guangxiProvince.id);

  cityRegions.forEach((region) => {
    const terms = unique([region.name, ...(region.aliases ?? []), ...(region.matchTerms ?? [])]);
    const explicitHit = (article.regionTags ?? []).some((tag) => terms.includes(tag));
    const entityHit = (article.entityIds ?? []).some((entityId) =>
      entityLookup.get(entityId)?.regionIds?.includes(region.id),
    );
    const mentionHit = terms.some((term) => text.includes(term));

    if (explicitHit || entityHit || mentionHit) {
      matched.add(region.id);
    }
  });

  return matched;
}

function buildMapDataset(articles, graph) {
  const entityLookup = new Map(graph.entities.map((entity) => [entity.id, entity]));
  const cityRegions = guangxiMapBase.regions;
  const articleRegionLookup = new Map(
    articles.map((article) => [article.id, inferArticleMapRegionIds(article, cityRegions, entityLookup)]),
  );

  const regions = guangxiMapBase.regions.map((region) => {
    const matchingArticles = [...articles]
      .filter((article) => {
        const matched = articleRegionLookup.get(article.id) ?? new Set();
        return matched.has(region.id);
      })
      .sort((left, right) => right.publishedAt.localeCompare(left.publishedAt));

    const articleIds = matchingArticles.map((article) => article.id);
    const categoryCounts = {
      enterprise: matchingArticles.filter((article) => article.category === "enterprise").length,
      technology: matchingArticles.filter((article) => article.category === "technology").length,
      policy: matchingArticles.filter((article) => article.category === "policy").length,
    };

    const graphEntityIds = graph.entities
      .filter((entity) => (entity.regionIds ?? []).includes(region.id))
      .map((entity) => entity.id);

  const entityIds = unique([...graphEntityIds, ...matchingArticles.flatMap((article) => article.entityIds ?? [])]).filter((entityId) =>
    entityLookup.has(entityId),
  );
    const subjectEntityCount = entityIds.filter(
      (entityId) => entityLookup.get(entityId)?.elementClass === "subject",
    ).length;

    const blockedTerms = new Set(
      unique([
        "广西",
        "全国",
        region.name,
        region.nameEn,
        ...(region.aliases ?? []),
        ...(region.matchTerms ?? []),
      ]).map((value) => String(value).toLowerCase()),
    );

    return {
      id: region.id,
      name: region.name,
      nameEn: region.nameEn,
      type: region.type,
      geometryKey: region.geometryKey,
      center: region.center,
      zoom: region.zoom,
      bdDistrictName: region.bdDistrictName,
      summary: region.summary,
      summaryEn: region.summaryEn,
      articleCount: articleIds.length,
      articleIds,
      categoryCounts,
      keywordHighlights: collectRegionKeywords(matchingArticles, blockedTerms),
      entityIds,
      latestArticleIds: articleIds.slice(0, 5),
      subjectEntityCount,
      isPriorityRegion: Boolean(region.isPriorityRegion),
      graphRegionId: region.graphRegionId || undefined,
    };
  });

  const legend = ["all", "enterprise", "technology", "policy"].map((mode) => ({
    mode,
    ranges: buildLegendRanges(
      Math.max(...regions.map((region) => getMapMetric(region, mode)), 0),
      mode,
    ),
  }));

  return {
    updatedAt: new Date().toISOString(),
    viewBox: guangxiMapBase.viewBox,
    geometryAssets: guangxiMapBase.geometryAssets,
    regions,
    metrics: {
      regionCount: regions.length,
      cityCount: regions.length,
      priorityRegionCount: regions.filter((region) => region.isPriorityRegion).length,
      totalArticles: articles.length,
      totalGraphEntities: graph.entities.length,
    },
    legend,
  };
}

function buildSummary(articles, sources, graph) {
  return {
    totalArticles: articles.length,
    totalSources: sources.filter((source) => source.isActive).length,
    guangxiArticles: articles.filter((article) => article.isGuangxiRelated).length,
    latestUpdateAt: new Date().toISOString(),
    totalEntities: graph.entities.length,
    totalEdges: graph.edges.length,
  };
}

async function fetchText(url) {
  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent": DEFAULT_USER_AGENT,
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    });
    const text = await response.text();
    return {
      ok: response.ok,
      status: response.status,
      url: response.url,
      text,
      contentType: response.headers.get("content-type") ?? "",
      error: null,
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      url,
      text: "",
      contentType: "",
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

async function fetchJson(url) {
  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent": DEFAULT_USER_AGENT,
        Accept: "application/json,text/plain,*/*",
      },
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    });
    const text = await response.text();
    return {
      ok: response.ok,
      status: response.status,
      url: response.url,
      data: JSON.parse(text),
      error: null,
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      url,
      data: [],
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

function shouldSkipHref(href) {
  return noisePatterns.some((pattern) => pattern.test(href));
}

function isSameHost(candidateUrl, sourceUrl) {
  try {
    return new URL(candidateUrl).hostname === new URL(sourceUrl).hostname;
  } catch {
    return false;
  }
}

function extractAnchors(html, pageUrl) {
  return [...html.matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)]
    .map((match) => {
      const href = toAbsoluteUrl(decodeHtmlEntities(match[1]), pageUrl);
      return {
        href,
        text: decodeHtmlEntities(stripTags(match[2])),
      };
    })
    .filter((item) => item.href && item.text);
}

function articlePathPatternsForSource(source) {
  const defaults = [/t\d+\.(?:s?html)$/i, /\/content\/id\/\d+\.html$/i, /\/\d{6,}\//, /\/blog-article\//i];
  const sourceSpecific = {
    "gx-dnr": [/\/xwzx\//i],
    "gx-gov": [/\/sydt\//i, /\/zfwj\//i],
    mnr: [/\/dt\//i, /\/ywbb\//i],
    cagis: [/\/Lists\/content\/id\//i],
    aircas: [/\/dtxw\//i],
    ogc: [/\/blog-article\//i],
    esa: [/\/Applications\/Observing_the_Earth\//i, /\/Newsroom\/Press_Releases\//i],
  };

  return [...defaults, ...(sourceSpecific[source.id] ?? [])];
}

function scoreCandidateLink(source, link) {
  const href = link.href;
  const text = cleanWhitespace(link.text);
  if (!href || !text || shouldSkipHref(href)) {
    return -100;
  }

  let score = 0;
  if (isSameHost(href, source.siteUrl)) {
    score += 4;
  }

  if (articlePathPatternsForSource(source).some((pattern) => pattern.test(href))) {
    score += 8;
  }

  if (text.length >= 8 && text.length <= 120) {
    score += 2;
  }

  if (text.length > 120) {
    score -= 3;
  }

  const lowerText = `${text} ${href}`.toLowerCase();
  for (const keyword of source.crawlRule.whitelist ?? []) {
    if (lowerText.includes(keyword.toLowerCase())) {
      score += 3;
      break;
    }
  }

  if (domainPhrases.some((phrase) => lowerText.includes(phrase.toLowerCase()))) {
    score += 2;
  }

  if (/list_|index\.html|index\.shtml|lists\/index|content\/index|categories|tag\/|#/.test(lowerText)) {
    score -= 5;
  }

  if (source.id === "esa" && !/earth|climate|satellite|mission|observation/i.test(lowerText)) {
    score -= 4;
  }

  if (source.id === "ogc" && !/geospatial|ogc|standard|api|integration|interoperability/i.test(lowerText)) {
    score -= 4;
  }

  return score;
}

function selectCandidateLinks(source, html, pageUrl) {
  const itemLimit = source.crawlRule.itemLimit ?? 6;
  const seen = new Set();

  return extractAnchors(html, pageUrl)
    .map((link) => ({ ...link, score: scoreCandidateLink(source, link) }))
    .filter((link) => link.score > 0)
    .sort((left, right) => right.score - left.score)
    .filter((link) => {
      if (seen.has(link.href)) {
        return false;
      }
      seen.add(link.href);
      return true;
    })
    .slice(0, itemLimit * 2);
}

function buildSummaryFromParagraphs(paragraphs) {
  const matched = paragraphs.find((paragraph) => paragraph.length >= 60);
  if (matched) {
    return matched.slice(0, 220);
  }
  return paragraphs[0]?.slice(0, 220) ?? "";
}

function isRelevantArticle(source, title, summary) {
  const text = `${title} ${summary}`.toLowerCase();
  const domainHit = [...(source.crawlRule.whitelist ?? []), ...domainPhrases].some((keyword) =>
    text.includes(keyword.toLowerCase()),
  );
  const guangxiHit = guangxiRegionSearchTerms.some((keyword) => text.includes(keyword.toLowerCase()));

  if (source.id === "ogc") {
    return domainHit || /geospatial|ogc|standard|api|interoperability|integration/i.test(text);
  }

  if (source.id === "esa") {
    return domainHit || /earth observation|satellite|climate|copernicus|mission|meteorological|remote sensing/i.test(text);
  }

  if (["gx-gov", "mnr", "supermap", "whu"].includes(source.id)) {
    return domainHit;
  }

  if (source.id === "cagis") {
    return domainHit || /地理信息|北斗|遥感|测绘|时空/i.test(text);
  }

  return domainHit || guangxiHit;
}

async function parseHtmlArticle(source, link) {
  const response = await fetchText(link.href);
  if (!response.ok) {
    return null;
  }

  const html = response.text;
  const paragraphs = extractParagraphs(html);
  const title = cleanTitle(
    pickFirst(
      getMetaContent(html, ["ArticleTitle", "og:title", "twitter:title"]),
      html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1],
      html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1],
      link.text,
    ),
    source.name,
  );

  const summary = pickFirstSanitized(
    getMetaContent(html, ["description", "Description", "og:description", "twitter:description"]),
    buildSummaryFromParagraphs(paragraphs),
    link.text,
    title,
  );

  if (!title || title.length < 6 || !summary || !isRelevantArticle(source, title, summary)) {
    return null;
  }

  const rawPublishedAt = pickFirst(
    getMetaContent(html, ["PubDate", "article:published_time", "publishdate", "publish-date", "dc.date"]),
    html.match(/<time[^>]+datetime=["']([^"']+)["']/i)?.[1],
    html.match(/(20\d{2}[-\/.年]\d{1,2}[-\/.月]\d{1,2}(?:\s+\d{1,2}:\d{2})?)/)?.[1],
    html.match(/(\d{2}\/\d{2}\/20\d{2})/)?.[1],
  );
  const publishedAt = parsePublishedAt(rawPublishedAt, source.language);
  if (!publishedAt || isBlockedOriginalUrl(response.url)) {
    return null;
  }

  return {
    id: createArticleId(source.id, response.url, title),
    slug: slugify(title),
    title,
    summary,
    coverImage: getMetaContent(html, ["Image", "og:image"]) || undefined,
    sourceName: source.name,
    sourceUrl: source.siteUrl,
    originalUrl: response.url,
    publishedAt,
    language: source.language === "en" ? "en" : "zh",
    category: undefined,
    keywords: splitKeywords(getMetaContent(html, ["Keywords", "keywords"])),
    regionTags: undefined,
    isGuangxiRelated: undefined,
    entityIds: [],
  };
}

async function crawlHtmlSource(source) {
  const itemLimit = source.crawlRule.itemLimit ?? 6;
  const entryUrls = unique([
    source.crawlRule.entryUrl,
    ...(source.crawlRule.fallbackEntryUrls ?? []),
    source.siteUrl,
  ]);

  let selectedLinks = [];
  let lastError = "";

  for (const entryUrl of entryUrls) {
    const response = await fetchText(entryUrl);
    if (!response.ok) {
      lastError = response.error || `HTTP ${response.status}`;
      continue;
    }

    const candidates = selectCandidateLinks(source, response.text, response.url);
    if (candidates.length > 0) {
      selectedLinks = candidates;
      break;
    }
  }

  const detailCandidates = selectedLinks.slice(0, itemLimit);
  const articles = [];

  for (const link of detailCandidates) {
    const article = await parseHtmlArticle(source, link);
    if (article) {
      articles.push(article);
    }
  }

  return {
    articles,
    fetchedCount: detailCandidates.length,
    note:
      articles.length > 0
        ? `实时抓取 ${articles.length} 篇，候选链接 ${detailCandidates.length} 条。`
        : `未抓取到符合规则的文章${lastError ? `：${lastError}` : ""}`,
    error: articles.length > 0 ? "" : lastError,
  };
}

function pickExcerptFromWp(post) {
  return pickFirstSanitized(post.excerpt?.rendered || "", post.content?.rendered || "");
}

async function crawlWpJsonSource(source) {
  const apiUrl = source.crawlRule.apiUrl;
  if (!apiUrl) {
    return {
      articles: [],
      fetchedCount: 0,
      note: "缺少 API 地址，已跳过。",
      error: "Missing apiUrl",
    };
  }

  const response = await fetchJson(apiUrl);
  if (!response.ok || !Array.isArray(response.data)) {
    return {
      articles: [],
      fetchedCount: 0,
      note: `API 抓取失败${response.error ? `：${response.error}` : ""}`,
      error: response.error || `HTTP ${response.status}`,
    };
  }

  const articles = response.data
    .map((post) => {
      const title = cleanTitle(post.title?.rendered, source.name);
      const summary = pickFirstSanitized(pickExcerptFromWp(post));
      if (!title || title.length < 6 || !summary || !isRelevantArticle(source, title, summary)) {
        return null;
      }

      return {
        id: createArticleId(source.id, post.link, title),
        slug: slugify(post.slug || title),
        title,
        summary,
        coverImage: undefined,
        sourceName: source.name,
        sourceUrl: source.siteUrl,
        originalUrl: post.link,
        publishedAt: parsePublishedAt(post.date_gmt || post.date, source.language) ?? new Date().toISOString(),
        language: source.language === "en" ? "en" : "zh",
        category: undefined,
        keywords: splitKeywords(stripTags(post.title?.rendered || "")),
        regionTags: undefined,
        isGuangxiRelated: undefined,
        entityIds: [],
      };
    })
    .filter(Boolean)
    .slice(0, source.crawlRule.itemLimit ?? 8);

  return {
    articles,
    fetchedCount: Array.isArray(response.data) ? response.data.length : 0,
    note: articles.length > 0 ? `通过 API 抓取 ${articles.length} 篇。` : "API 返回成功，但没有匹配到合规文章。",
    error: articles.length > 0 ? "" : "No matched articles",
  };
}

async function crawlSource(source) {
  const startedAt = new Date().toISOString();
  let result;

  if (!source.isActive) {
    result = { articles: [], fetchedCount: 0, note: "来源已停用。", error: "" };
  } else if (source.crawlRule.parser === "wp-json" || source.crawlRule.mode === "api") {
    result = await crawlWpJsonSource(source);
  } else {
    result = await crawlHtmlSource(source);
  }

  const finishedAt = new Date().toISOString();
  return {
    sourceId: source.id,
    sourceName: source.name,
    startedAt,
    finishedAt,
    status: result.articles.length > 0 ? "fetched" : result.error ? "failed" : "skipped",
    fetchedCount: result.fetchedCount,
    articles: result.articles,
    note: result.note,
    error: result.error,
  };
}

function finalizeLogs(sources, crawlResults, dedupedArticles, fallbackSeedArticles) {
  const finalCounts = new Map();
  dedupedArticles.forEach((article) => {
    finalCounts.set(article.sourceName, (finalCounts.get(article.sourceName) ?? 0) + 1);
  });

  const fallbackCounts = new Map();
  fallbackSeedArticles.forEach((article) => {
    fallbackCounts.set(article.sourceName, (fallbackCounts.get(article.sourceName) ?? 0) + 1);
  });

  const resultMap = new Map(crawlResults.map((result) => [result.sourceId, result]));

  return sources.map((source) => {
    const result = resultMap.get(source.id);
    const fallbackCount = fallbackCounts.get(source.name) ?? 0;
    const publishedCount = finalCounts.get(source.name) ?? 0;

    if (result && result.articles.length > 0) {
      return {
        sourceId: source.id,
        sourceName: source.name,
        startedAt: result.startedAt,
        finishedAt: result.finishedAt,
        status: "fetched",
        fetchedCount: result.fetchedCount,
        publishedCount,
        duplicateCount: Math.max(result.articles.length - publishedCount, 0),
        note: result.note,
      };
    }

    if (fallbackCount > 0) {
      return {
        sourceId: source.id,
        sourceName: source.name,
        startedAt: result?.startedAt ?? new Date().toISOString(),
        finishedAt: result?.finishedAt ?? new Date().toISOString(),
        status: "seeded",
        fetchedCount: result?.fetchedCount ?? 0,
        publishedCount,
        duplicateCount: Math.max(fallbackCount - publishedCount, 0),
        note: result?.note ? `${result.note} 已自动回退为内置种子数据。` : "实时抓取失败，已自动回退为内置种子数据。",
      };
    }

    return {
      sourceId: source.id,
      sourceName: source.name,
      startedAt: result?.startedAt ?? new Date().toISOString(),
      finishedAt: result?.finishedAt ?? new Date().toISOString(),
      status: result?.status ?? "skipped",
      fetchedCount: result?.fetchedCount ?? 0,
      publishedCount,
      duplicateCount: 0,
      note: result?.note ?? "当前无可用文章。",
    };
  });
}

async function loadDatabaseArticles(skipDatabase = false) {
  if (skipDatabase) {
    return [];
  }
  const config = await datasource();
  if (!config) return [];
  let connection;
  try {
    const mysqlModule = await import("mysql2/promise");
    const mysql = mysqlModule.default ?? mysqlModule;
    connection = await mysql.createConnection(config);
    const summaryWhere = requiredSummaryTerms.map(() => "v.summary LIKE ?").join(" OR ");
    const [rows] = await connection.query(
      `SELECT
         n.news_code AS id,
         n.slug,
         v.title,
         v.summary,
         v.cover_image AS coverImage,
         s.name AS sourceName,
         v.source_url AS sourceUrl,
         v.original_url AS originalUrl,
         v.published_at AS publishedAt,
         v.language,
         v.category,
         v.keywords_json AS keywordsJson,
         v.region_tags_json AS regionTagsJson,
         v.entity_ids_json AS entityIdsJson,
         v.is_guangxi_related AS isGuangxiRelated
       FROM news n
       JOIN news_versions v ON n.current_version_id = v.id
       JOIN sources s ON n.source_id = s.id
       WHERE v.published_at >= '2024-01-01'
         AND v.published_at <= NOW()
         AND s.active = 1
         AND s.whitelist_entity_id IS NOT NULL
         AND s.whitelist_entity_id <> ''
         AND v.url_status = 'accessible'
         AND (${summaryWhere})
       ORDER BY v.published_at DESC, n.id DESC`,
      requiredSummaryTerms.map((term) => `%${term}%`),
    );
    return rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      summary: row.summary,
      coverImage: row.coverImage || undefined,
      sourceName: row.sourceName,
      sourceUrl: row.sourceUrl,
      originalUrl: row.originalUrl,
      publishedAt: new Date(row.publishedAt).toISOString(),
      language: row.language === "en" ? "en" : "zh",
      category: row.category || undefined,
      keywords: parseJsonList(row.keywordsJson),
      regionTags: parseJsonList(row.regionTagsJson),
      isGuangxiRelated: Boolean(row.isGuangxiRelated),
      entityIds: parseJsonList(row.entityIdsJson),
    }));
  } catch (error) {
    console.warn(`Database article export skipped: ${error.message}`);
    return [];
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

async function main() {
  await mkdir(generatedDir, { recursive: true });

  const [sources, seedArticles, seedBaseEntities] = await Promise.all([
    readJson(path.join(configDir, "sources.json")),
    readJson(path.join(seedDir, "articles.json")),
    readJson(path.join(seedDir, "entities.json")),
  ]);
  const articleBaseEntities = mergeBaseEntities(seedBaseEntities, graphResearchBase.entities);
  const graphBaseEntities = graphResearchBase.entities;

  const useSeedOnlyRefresh =
    process.env.APP_DATA_REFRESH_MODE === "seed" ||
    process.env.APP_SKIP_LIVE_CRAWL === "1" ||
    process.env.APP_SKIP_LIVE_CRAWL === "true";
  const databaseArticles = await loadDatabaseArticles(useSeedOnlyRefresh);
  const crawlResults = [];
  if (databaseArticles.length === 0 && !useSeedOnlyRefresh) {
    for (const source of sources.filter((item) => item.isActive)) {
      crawlResults.push(await crawlSource(source));
    }
  }

  const liveArticles = databaseArticles.length > 0
    ? databaseArticles
    : crawlResults.flatMap((result) => result.articles);
  const liveSourceNames = new Set(liveArticles.map((article) => article.sourceName));
  const fallbackSeedArticles = databaseArticles.length > 0
    ? []
    : seedArticles.filter((article) => !liveSourceNames.has(article.sourceName));

  const sourceLookup = new Map(sources.map((source) => [source.name, source]));

  const normalizedArticles = [...liveArticles, ...fallbackSeedArticles]
    .map((article, index) => normalizeArticle(article, index, articleBaseEntities, sourceLookup))
    .filter(Boolean)
    .sort((left, right) => right.publishedAt.localeCompare(left.publishedAt));

  const dedupedArticles = databaseArticles.length > 0 ? normalizedArticles : dedupeArticles(normalizedArticles);
  const graph = buildKnowledgeGraph(dedupedArticles, graphBaseEntities);
  auditKnowledgeGraph(graph);
  const map = buildMapDataset(dedupedArticles, graph);
  const wordCloud = buildWordCloud(dedupedArticles);
  const industryChain = buildIndustryChainDataset(dedupedArticles);
  const logs = finalizeLogs(sources, crawlResults, dedupedArticles, fallbackSeedArticles);
  const summary = buildSummary(dedupedArticles, sources, graph);

  await Promise.all([
    writeFile(path.join(generatedDir, "articles.json"), JSON.stringify(dedupedArticles, null, 2)),
    writeFile(path.join(generatedDir, "sources.json"), JSON.stringify(sources, null, 2)),
    writeFile(path.join(generatedDir, "word-cloud.json"), JSON.stringify(wordCloud, null, 2)),
    writeFile(path.join(generatedDir, "industry-chain.json"), JSON.stringify(industryChain, null, 2)),
    writeFile(path.join(generatedDir, "knowledge-graph.json"), JSON.stringify(graph, null, 2)),
    writeFile(path.join(generatedDir, "map.json"), JSON.stringify(map, null, 2)),
    writeFile(path.join(generatedDir, "logs.json"), JSON.stringify(logs, null, 2)),
    writeFile(path.join(generatedDir, "summary.json"), JSON.stringify(summary, null, 2)),
  ]);

  console.log(
    `Generated ${dedupedArticles.length} articles, ${graph.entities.length} entities and ${graph.edges.length} graph edges.`,
  );
  console.log(
    `Live articles: ${liveArticles.length}; seed fallback articles: ${fallbackSeedArticles.length}; source=${databaseArticles.length > 0 ? "database" : useSeedOnlyRefresh ? "seed" : "crawler"}.`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});





