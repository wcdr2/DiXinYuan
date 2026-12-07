export type Locale = "zh" | "en";

export type ArticleCategory = "enterprise" | "technology" | "policy";

export type SourceType =
  | "government"
  | "association"
  | "research"
  | "university"
  | "enterprise"
  | "international";

export type TrustLevel = "high" | "medium";

export type EntityType =
  | "policy"
  | "enterprise"
  | "institution"
  | "university"
  | "park"
  | "project"
  | "technology"
  | "region";

export type GraphElementClass =
  | "subject"
  | "goal"
  | "content"
  | "activity"
  | "evaluation";

export type GraphRelationType =
  | "related"
  | "guides"
  | "drives"
  | "supports"
  | "located_in"
  | "pursues"
  | "organizes"
  | "focuses_on"
  | "enables"
  | "constrains"
  | "collaborates_with"
  | "assesses";

export interface Scorecard {
  factorSupport: number;
  carrierCapacity: number;
  collaborationLevel: number;
  applicationOutput: number;
  comprehensiveBenefit: number;
}

export interface EvidenceRef {
  id?: string;
  kind: "article" | "research";
  title: string;
  articleId?: string;
  sourceLabel: string;
  url?: string;
  publishedAt?: string;
}

export interface GraphTaxonomyItem {
  key: GraphElementClass;
  labelZh: string;
  labelEn: string;
  descriptionZh: string;
  descriptionEn: string;
}

export interface GraphRegionScope {
  id: string;
  labelZh: string;
  labelEn: string;
  spatialScope: "province" | "city" | "park" | "project";
  parentId?: string;
}

export interface CrawlRule {
  mode?: "seed" | "seed-or-rss" | "rss" | "homepage-monitor" | "api";
  entryUrl?: string;
  feedUrls?: string[];
  fallbackEntryUrls?: string[];
  parser?: "rss" | "atom" | "html-list" | "wp-json" | "sitemap";
  apiUrl?: string;
  whitelist?: string[];
  itemLimit?: number;
  maxPages?: number;
  maxSitemaps?: number;
  paginationTemplate?: string;
  linkAllowPatterns?: string[];
  linkDenyPatterns?: string[];
  requireKeywordMatch?: boolean;
  notes?: string;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  summary: string;
  coverImage: string;
  sourceId?: string;
  sourceName: string;
  sourceUrl: string;
  originalUrl: string;
  publishedAt: string;
  lastSeenAt?: string;
  language: "zh" | "en";
  category: ArticleCategory;
  keywords: string[];
  regionTags: string[];
  isGuangxiRelated: boolean;
  entityIds: string[];
}

export interface ArticlePage {
  content: Article[];
  page: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  hasPrevious: boolean;
  hasNext: boolean;
}

export interface Source {
  id: string;
  name: string;
  type: SourceType;
  siteUrl: string;
  language: "zh" | "en" | "mixed";
  trustLevel: TrustLevel;
  whitelistEntityId?: string;
  isActive: boolean;
  crawlRule: CrawlRule;
}

export interface WordCloudItem {
  term: string;
  weight: number;
  category: ArticleCategory | "all";
  period: "7d" | "30d" | "90d";
  articleCount: number;
  keywordId?: string;
  previousCount?: number;
  from?: string;
  to?: string;
}

export type IndustryChainPhase = "upstream" | "midstream" | "downstream" | "feedback";

export type IndustryChainTrend = "rising" | "stable" | "adjusting" | "risk_watch";

export interface IndustryChainEvidenceArticle {
  id: string;
  slug: string;
  title: string;
  sourceName: string;
  publishedAt: string;
  summary: string;
  category: ArticleCategory;
  stageIds: string[];
}

export interface IndustryChainStage {
  id: string;
  phase: IndustryChainPhase;
  labelZh: string;
  labelEn: string;
  descriptionZh: string;
  descriptionEn: string;
  keywords: string[];
  articleIds: string[];
  heatScore: number;
  growthRate: number;
  evidenceCount: number;
  confidence: number;
  trend: IndustryChainTrend;
  opportunitySignals: string[];
  riskSignals: string[];
}

export interface IndustryChainPhaseSummary {
  phase: IndustryChainPhase;
  labelZh: string;
  labelEn: string;
  heatScore: number;
  evidenceCount: number;
  trend: IndustryChainTrend;
  stageIds: string[];
}

export interface IndustryChainForecast {
  summaryZh: string;
  summaryEn: string;
  driversZh: string[];
  driversEn: string[];
  risksZh: string[];
  risksEn: string[];
  recommendationsZh: string[];
  recommendationsEn: string[];
  model: "deterministic-fallback" | string;
  generatedAt: string;
}

export interface IndustryChainTrendPoint {
  year: number;
  actual?: number;
  predicted?: number;
  sentimentPositive: number;
  sentimentNeutral: number;
  sentimentNegative: number;
}

export interface IndustryChainDriverWeight {
  labelZh: string;
  labelEn: string;
  weight: number;
}

export interface IndustryChainImpactEvent {
  title: string;
  impactScore: number;
}

export interface IndustryChainRegionDistribution {
  regionId?: string;
  region: string;
  value: number;
}

export interface IndustryChainPhaseShare {
  phase: IndustryChainPhase;
  labelZh: string;
  labelEn: string;
  percent: number;
}

export interface IndustryChainDashboard {
  baseYear: number;
  forecastEndYear: number;
  scaleAmount: number;
  forecastScaleAmount: number;
  enterpriseCount: number;
  employeeCount: number;
  coveredCities: number;
  coveredDistricts: number;
  cagr: number;
  healthIndex: number;
  evaluation: {
    mape: number;
    rmse: number;
    r2: number;
    accuracy: number;
  };
  trendSeries: IndustryChainTrendPoint[];
  driverWeights: IndustryChainDriverWeight[];
  impactEvents: IndustryChainImpactEvent[];
  regionDistribution: IndustryChainRegionDistribution[];
  phaseShares: IndustryChainPhaseShare[];
}

export interface IndustryChainDataset {
  updatedAt: string;
  summary: {
    totalStages: number;
    totalEvidenceArticles: number;
    averageConfidence: number;
    strongestStageId: string;
    leadingTrendStageId: string;
  };
  phases: IndustryChainPhaseSummary[];
  stages: IndustryChainStage[];
  forecast: IndustryChainForecast;
  dashboard: IndustryChainDashboard;
  evidenceArticles: IndustryChainEvidenceArticle[];
}

export interface IndustryChainPreviewData {
  status: "live" | "stale" | "archive";
  phases: Array<Pick<IndustryChainPhaseSummary, "phase" | "labelZh" | "labelEn" | "heatScore">>;
  heatIndex: number;
  forecastIndex: number;
  confidence: number;
}

export interface Entity {
  id: string;
  name: string;
  type: EntityType;
  aliases: string[];
  intro: string;
  region: string;
  relatedArticleIds: string[];
  elementClass?: GraphElementClass;
  subtype?: string;
  spatialScope?: "province" | "city" | "park" | "project";
  parentId?: string;
  regionIds?: string[];
  tags?: string[];
  sourceRefs?: EvidenceRef[];
  scorecard?: Scorecard;
  displayOrder?: number;
  knowledgeKind?: "framework" | "official" | "news" | "mixed";
  radialPriority?: number;
}

export interface GraphEdge {
  sourceEntityId: string;
  targetEntityId: string;
  relationType: GraphRelationType;
  evidenceArticleIds: string[];
  evidenceRefs?: EvidenceRef[];
  weight: number;
  viewModes?: Array<"layered">;
}

export interface GraphDataset {
  entities: Entity[];
  edges: GraphEdge[];
  regionScopes?: GraphRegionScope[];
  taxonomy?: {
    elementClasses: GraphTaxonomyItem[];
  };
  views?: {
    layered?: {
      columns: Array<{
        elementClass: GraphElementClass;
        entityIds?: string[];
      }>;
    };
    radial?: {
      defaultRegionId?: string;
      maxVisiblePerRegion?: number;
      cityEntityTarget?: number;
      centerTitleZh?: string;
      centerTitleEn?: string;
    };
  };
}

export interface CrawlLog {
  sourceId: string;
  sourceName: string;
  startedAt: string;
  finishedAt: string;
  status: string;
  fetchedCount: number;
  candidateCount?: number;
  acceptedCount?: number;
  rejectedCount?: number;
  publishedCount: number;
  duplicateCount: number;
  coverageStatus?: string;
  errorMessage?: string;
  note: string;
}

export interface SummaryMetrics {
  totalArticles: number;
  totalSources: number;
  guangxiArticles: number;
  latestUpdateAt: string;
  totalEntities: number;
  totalEdges: number;
}

export type MapMode = "all" | ArticleCategory;

export interface MapCategoryCounts {
  enterprise: number;
  technology: number;
  policy: number;
}

export interface MapLegendRange {
  min: number;
  max: number;
  labelZh: string;
  labelEn: string;
  color: string;
}

export interface MapLegend {
  mode: MapMode;
  ranges: MapLegendRange[];
}

export interface MapGeometryAsset {
  id: string;
  path: string;
  labelX: number;
  labelY: number;
  labelAlign?: "start" | "middle" | "end";
}

export interface MapRegion {
  id: string;
  name: string;
  nameEn: string;
  type: "city";
  geometryKey: string;
  center: [number, number];
  zoom?: number;
  bdDistrictName?: string;
  summary: string;
  summaryEn: string;
  articleCount: number;
  articleIds: string[];
  categoryCounts: MapCategoryCounts;
  keywordHighlights: string[];
  entityIds: string[];
  latestArticleIds: string[];
  subjectEntityCount: number;
  isPriorityRegion: boolean;
  graphRegionId?: string;
}

export interface MapDatasetMetrics {
  regionCount: number;
  cityCount: number;
  priorityRegionCount: number;
  totalArticles: number;
  totalGraphEntities: number;
}

export interface MapDataset {
  updatedAt: string;
  viewBox: string;
  geometryAssets: MapGeometryAsset[];
  regions: MapRegion[];
  metrics: MapDatasetMetrics;
  legend: MapLegend[];
}

