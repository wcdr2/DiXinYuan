package cn.dixinyuan.news.service;

import cn.dixinyuan.news.dto.ArticleDto;
import cn.dixinyuan.news.entity.DatasetSnapshotEntity;
import cn.dixinyuan.news.mapper.DatasetSnapshotMapper;
import cn.dixinyuan.news.support.JsonSupport;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;

@Service
public class DatasetSnapshotRefreshService {
  private final DatasetSnapshotMapper datasetSnapshotMapper;
  private final NewsQueryService newsQueryService;
  private final JsonSupport jsonSupport;

  public DatasetSnapshotRefreshService(
      DatasetSnapshotMapper datasetSnapshotMapper,
      NewsQueryService newsQueryService,
      JsonSupport jsonSupport) {
    this.datasetSnapshotMapper = datasetSnapshotMapper;
    this.newsQueryService = newsQueryService;
    this.jsonSupport = jsonSupport;
  }

  public int refreshDerivedSnapshots(Long crawlRunId) {
    List<ArticleDto> articles = newsQueryService.loadCurrentArticles();
    upsert(crawlRunId, "summary", buildSummary(articles));
    upsert(crawlRunId, "word-cloud", buildWordCloud(articles));
    upsert(crawlRunId, "industry-chain", buildIndustryChain(articles));
    return 3;
  }

  private void upsert(Long crawlRunId, String type, Object payload) {
    datasetSnapshotMapper.update(
        null,
        new LambdaUpdateWrapper<DatasetSnapshotEntity>()
            .eq(DatasetSnapshotEntity::getDatasetType, type)
            .set(DatasetSnapshotEntity::getActive, false));
    DatasetSnapshotEntity snapshot = new DatasetSnapshotEntity();
    snapshot.setCrawlRunId(crawlRunId);
    snapshot.setDatasetType(type);
    snapshot.setPayloadJson(jsonSupport.stringify(payload));
    snapshot.setActive(true);
    datasetSnapshotMapper.insert(snapshot);
  }

  private static Map<String, Object> buildSummary(List<ArticleDto> articles) {
    Map<String, Object> summary = new LinkedHashMap<>();
    summary.put("totalArticles", articles.size());
    summary.put("totalSources", articles.stream().map(ArticleDto::sourceName).distinct().count());
    summary.put("guangxiArticles", articles.stream().filter(ArticleDto::isGuangxiRelated).count());
    summary.put("latestUpdateAt", Instant.now().toString());
    summary.put("totalEntities", articles.stream().flatMap(article -> article.entityIds().stream()).distinct().count());
    summary.put("totalEdges", 0);
    return summary;
  }

  private static List<Map<String, Object>> buildWordCloud(List<ArticleDto> articles) {
    Map<String, WordEntry> all = new LinkedHashMap<>();
    Map<String, WordEntry> enterprise = new LinkedHashMap<>();
    Map<String, WordEntry> technology = new LinkedHashMap<>();
    Map<String, WordEntry> policy = new LinkedHashMap<>();
    Map<String, Map<String, WordEntry>> byCategory = Map.of(
        "all", all,
        "enterprise", enterprise,
        "technology", technology,
        "policy", policy);
    for (ArticleDto article : articles) {
      var date = java.time.OffsetDateTime.parse(article.publishedAt()).atZoneSameInstant(java.time.ZoneId.of("Asia/Taipei")).toLocalDate();
      var today = java.time.LocalDate.now(java.time.ZoneId.of("Asia/Taipei"));
      if (date.isBefore(today.minusDays(29)) || date.isAfter(today)) continue;
      for (String keyword : article.keywords()) {
        addWord(all, keyword, "all", article.id(), Boolean.TRUE.equals(article.isGuangxiRelated()));
        addWord(byCategory.getOrDefault(article.category(), technology), keyword, article.category(), article.id(), Boolean.TRUE.equals(article.isGuangxiRelated()));
      }
    }
    List<Map<String, Object>> items = new ArrayList<>();
    byCategory.values().forEach(map -> map.values().stream()
        .sorted((left, right) -> Integer.compare(right.weight, left.weight))
        .limit(20)
        .map(WordEntry::toMap)
        .forEach(items::add));
    return items;
  }

  private static Map<String, Object> buildIndustryChain(List<ArticleDto> articles) {
    List<StageDefinition> definitions = List.of(
        new StageDefinition("core-hardware", "upstream", "核心硬件装备", "Core Hardware", List.of("测绘装备", "北斗终端", "北斗", "激光雷达", "无人机", "航测", "GNSS", "高精度定位", "低空")),
        new StageDefinition("base-software", "upstream", "基础软件平台", "Base Software", List.of("GIS", "地理信息系统", "遥感解译", "时空数据库", "软件平台", "GeoAI", "InSAR")),
        new StageDefinition("base-data", "upstream", "基础数据资源", "Base Data Resources", List.of("基础测绘", "实景三维", "卫星遥感", "遥感影像", "天地图", "基础地理信息", "三维模型")),
        new StageDefinition("spatial-processing", "midstream", "空间数据加工", "Spatial Data Processing", List.of("数据加工", "影像解译", "三维建模", "地理信息数据建库", "地图编制", "AI解译", "点云")),
        new StageDefinition("spatiotemporal-platform", "midstream", "时空大数据平台", "Spatiotemporal Platforms", List.of("时空大数据", "数字广西", "智慧城市", "时空大脑", "一张图", "数据平台", "空间信息服务")),
        new StageDefinition("industry-solutions", "midstream", "行业解决方案", "Industry Solutions", List.of("解决方案", "自然资源", "林业", "水利", "农业", "交通", "应急", "行业应用")),
        new StageDefinition("government-applications", "downstream", "政务应用场景", "Government Applications", List.of("政务", "自然资源管理", "国土空间规划", "耕地保护", "执法监察", "智慧交通", "应急管理", "防灾减灾")),
        new StageDefinition("industrial-applications", "downstream", "产业应用场景", "Industrial Applications", List.of("智慧农业", "甘蔗", "林业", "电力巡检", "产业应用", "农业遥感", "无人机巡检")),
        new StageDefinition("low-altitude-economy", "downstream", "低空经济支撑", "Low-altitude Economy", List.of("低空经济", "低空", "飞行服务", "起降场地", "通用机场", "无人机产业", "低空遥感")),
        new StageDefinition("asean-cross-border", "downstream", "东盟跨境应用", "ASEAN Cross-border Applications", List.of("东盟", "中国—东盟", "跨境", "RCEP", "卫星导航", "遥感应用中心", "印度尼西亚", "技术输出")),
        new StageDefinition("policy-path", "feedback", "政策作用路径", "Policy Transmission", List.of("政策", "行动方案", "规划", "目标", "财政投入", "资源配置", "审批", "制度", "数据开放")),
        new StageDefinition("factor-response", "feedback", "要素响应速度", "Factor Response Speed", List.of("响应速度", "技术响应", "市场响应", "制度响应", "企业数量", "资质单位", "周期", "时滞")),
        new StageDefinition("benefit-evaluation", "feedback", "效益量化评估", "Benefit Evaluation", List.of("效益", "投入产出", "贡献率", "服务覆盖", "节约财政", "访问量", "覆盖率", "评估")));
    List<Map<String, Object>> stages = definitions.stream()
        .map(definition -> toIndustryStage(definition, articles))
        .toList();
    Map<String, Object> forecast = new LinkedHashMap<>();
    forecast.put("summaryZh", "当前产业链趋势研判由新闻关键词、链段命中和证据数量自动生成；配置 DeepSeek 后，前台会进一步生成 AI 文本研判。");
    forecast.put("summaryEn", "The current forecast is generated from news keywords, stage matches and evidence volume. When DeepSeek is configured, the frontend will request an AI narrative forecast.");
    forecast.put("driversZh", List.of("新闻热度", "链段证据", "政策与场景信号"));
    forecast.put("driversEn", List.of("News heat", "Stage evidence", "Policy and scenario signals"));
    forecast.put("risksZh", List.of("证据样本偏少时需人工复核"));
    forecast.put("risksEn", List.of("Manual review is needed when evidence is thin"));
    forecast.put("recommendationsZh", List.of("优先跟踪低空经济、东盟跨境应用与时空大数据平台。"));
    forecast.put("recommendationsEn", List.of("Track low-altitude economy, ASEAN applications and spatiotemporal platforms first."));
    forecast.put("model", "deterministic-fallback");
    forecast.put("generatedAt", Instant.now().toString());
    List<Map<String, Object>> evidenceArticles = articles.stream()
        .limit(36)
        .map(article -> {
          Map<String, Object> item = new LinkedHashMap<>();
          item.put("id", article.id());
          item.put("slug", article.slug());
          item.put("title", article.title());
          item.put("sourceName", article.sourceName());
          item.put("publishedAt", article.publishedAt());
          item.put("summary", article.summary());
          item.put("category", article.category());
          item.put("stageIds", List.of());
          return item;
        })
        .toList();
    Map<String, Object> payload = new LinkedHashMap<>();
    payload.put("updatedAt", Instant.now().toString());
    payload.put("summary", Map.of(
        "totalStages", stages.size(),
        "totalEvidenceArticles", evidenceArticles.size(),
        "averageConfidence", stages.stream().mapToInt(stage -> (Integer) stage.get("confidence")).sum() / Math.max(stages.size(), 1),
        "strongestStageId", stages.isEmpty() ? "" : stages.get(0).get("id"),
        "leadingTrendStageId", stages.isEmpty() ? "" : stages.get(0).get("id")));
    payload.put("phases", List.of(
        phaseSummary("upstream", "上游基础支撑", "Upstream Foundations", stages),
        phaseSummary("midstream", "中游平台服务", "Midstream Platforms", stages),
        phaseSummary("downstream", "下游场景应用", "Downstream Applications", stages),
        phaseSummary("feedback", "反馈治理", "Feedback Governance", stages)));
    payload.put("stages", stages);
    payload.put("forecast", forecast);
    payload.put("evidenceArticles", evidenceArticles);
    return payload;
  }

  private static Map<String, Object> toIndustryStage(StageDefinition definition, List<ArticleDto> articles) {
    List<ArticleDto> matched = articles.stream()
        .filter(article -> matchesAny(article, definition.keywords()))
        .toList();
    int heatScore = Math.min(100, matched.size() * 18 + matched.stream().mapToInt(article -> Boolean.TRUE.equals(article.isGuangxiRelated()) ? 4 : 2).sum());
    int confidence = Math.max(12, Math.min(96, matched.size() * 10 + heatScore / 3));
    Map<String, Object> stage = new LinkedHashMap<>();
    stage.put("id", definition.id());
    stage.put("phase", definition.phase());
    stage.put("labelZh", definition.labelZh());
    stage.put("labelEn", definition.labelEn());
    stage.put("descriptionZh", definition.labelZh() + "是产业链趋势研判的固定分析链段。");
    stage.put("descriptionEn", definition.labelEn() + " is a fixed analytical stage in the industry-chain forecast.");
    stage.put("keywords", definition.keywords());
    stage.put("articleIds", matched.stream().map(ArticleDto::id).toList());
    stage.put("heatScore", heatScore);
    stage.put("growthRate", matched.isEmpty() ? 0 : 100);
    stage.put("evidenceCount", matched.size());
    stage.put("confidence", confidence);
    stage.put("trend", matched.isEmpty() ? "stable" : "rising");
    stage.put("opportunitySignals", definition.keywords().stream().limit(4).toList());
    stage.put("riskSignals", matched.size() <= 1 ? List.of("证据样本偏少") : List.of());
    return stage;
  }

  private static Map<String, Object> phaseSummary(String phase, String labelZh, String labelEn, List<Map<String, Object>> stages) {
    List<Map<String, Object>> phaseStages = stages.stream().filter(stage -> phase.equals(stage.get("phase"))).toList();
    int heatScore = phaseStages.stream().mapToInt(stage -> (Integer) stage.get("heatScore")).sum() / Math.max(phaseStages.size(), 1);
    int evidenceCount = phaseStages.stream().mapToInt(stage -> (Integer) stage.get("evidenceCount")).sum();
    return Map.of(
        "phase", phase,
        "labelZh", labelZh,
        "labelEn", labelEn,
        "heatScore", heatScore,
        "evidenceCount", evidenceCount,
        "trend", evidenceCount > 0 ? "rising" : "stable",
        "stageIds", phaseStages.stream().map(stage -> (String) stage.get("id")).toList());
  }

  private static boolean matchesAny(ArticleDto article, List<String> keywords) {
    String text = String.join(" ",
        article.title(),
        article.summary(),
        article.sourceName(),
        String.join(" ", article.keywords()),
        String.join(" ", article.regionTags()));
    return keywords.stream().anyMatch(text::contains);
  }

  private static void addWord(Map<String, WordEntry> map, String term, String category, String articleId, boolean guangxi) {
    if (term == null || term.isBlank()) {
      return;
    }
    WordEntry entry = map.computeIfAbsent(term, key -> new WordEntry(term, category));
    entry.weight += guangxi ? 2 : 1;
    entry.articleIds.add(articleId);
  }

  private static final class WordEntry {
    final String term;
    final String category;
    final List<String> articleIds = new ArrayList<>();
    int weight;

    WordEntry(String term, String category) {
      this.term = term;
      this.category = category;
    }

    Map<String, Object> toMap() {
      Map<String, Object> map = new LinkedHashMap<>();
      map.put("term", term);
      map.put("weight", weight);
      map.put("category", category);
      map.put("period", "30d");
      map.put("articleCount", articleIds.stream().distinct().count());
      return map;
    }
  }

  private record StageDefinition(
      String id,
      String phase,
      String labelZh,
      String labelEn,
      List<String> keywords) {}
}
