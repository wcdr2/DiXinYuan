package cn.dixinyuan.news.service;

import cn.dixinyuan.news.dto.ArticleDto;
import cn.dixinyuan.news.support.HashSupport;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.text.Normalizer;
import java.time.Instant;
import java.util.ArrayList;
import java.util.BitSet;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

@Service
public class KnowledgeGraphService {
  private final NewsQueryService news;
  private final ObjectMapper json;
  private final Path templatePath;
  private ObjectNode template;
  private String templateStamp;
  private String structureVersion;
  private ObjectNode snapshot;
  private Map<String, Match> previousMatches = Map.of();
  private long nextCheck;

  public KnowledgeGraphService(NewsQueryService news, ObjectMapper json, @Value("${app.import-root}") String root) {
    this.news = news;
    this.json = json;
    this.templatePath = Path.of(root, "generated", "knowledge-graph.json");
  }

  public synchronized ObjectNode current() throws IOException {
    if (snapshot != null && System.nanoTime() < nextCheck) return snapshot;
    String stamp = Files.isRegularFile(templatePath) ? Files.getLastModifiedTime(templatePath) + "/" + Files.size(templatePath) : "packaged";
    if (!stamp.equals(templateStamp)) {
      try (var input = stamp.equals("packaged") ? new ClassPathResource("graph/knowledge-graph.json").getInputStream() : Files.newInputStream(templatePath)) {
        JsonNode candidate = json.readTree(input);
        if (!(candidate instanceof ObjectNode graph)) throw new IOException("Missing graph template");
        validate(graph);
        template = graph;
        structureVersion = HashSupport.sha256(graph.toString());
        templateStamp = stamp;
      }
    }
    List<ArticleDto> articles = news.loadCurrentArticles();
    var digest = new StringBuilder();
    var rows = new ArrayList<Report>(articles.size());
    for (var article : articles) {
      var row = new Report(article.id(), article.slug(), article.title(), article.summary(), article.sourceName(),
          article.originalUrl(), article.publishedAt(), article.keywords(), article.regionTags(), Boolean.TRUE.equals(article.isGuangxiRelated()));
      rows.add(row);
      digest.append(json.writeValueAsString(row)).append('\n');
    }
    String evidenceVersion = HashSupport.sha256(digest.toString());
    String revision = HashSupport.sha256("research-v1/" + structureVersion + "/" + evidenceVersion);
    if (snapshot == null || !snapshot.path("revision").asText().equals(revision)) {
      var reusable = snapshot != null && snapshot.path("structureVersion").asText().equals(structureVersion)
          ? previousMatches : Map.<String, Match>of();
      var matches = matchReports(template, rows, reusable);
      ObjectNode next = attachEvidence(template, rows, matches, json);
      next.put("schemaVersion", "research-v1").put("revision", revision).put("structureVersion", structureVersion)
          .put("evidenceVersion", evidenceVersion).put("generatedAt", Instant.now().toString());
      snapshot = next;
      previousMatches = matches;
    }
    nextCheck = System.nanoTime() + TimeUnit.SECONDS.toNanos(15);
    return snapshot;
  }

  static void validate(ObjectNode graph) throws IOException {
    var ids = new HashSet<String>();
    if (!graph.path("entities").isArray() || !graph.path("edges").isArray() || !graph.path("regionScopes").isArray()
        || !graph.path("taxonomy").path("elementClasses").isArray()) throw new IOException("Incomplete research template");
    for (var entity : graph.path("entities")) {
      String id = entity.path("id").asText();
      if (id.isBlank() || entity.path("name").asText().isBlank() || !ids.add(id)) throw new IOException("Invalid graph entity: " + id);
    }
    if (!ids.contains("guangxi")) throw new IOException("Missing province root");
    for (var scope : graph.path("regionScopes")) {
      if (!ids.contains(scope.path("id").asText())) throw new IOException("Unknown graph region");
    }
    var edges = new HashSet<List<String>>();
    for (var edge : graph.path("edges")) {
      String from = edge.path("sourceEntityId").asText(), to = edge.path("targetEntityId").asText();
      if (!ids.contains(from) || !ids.contains(to) || !edges.add(List.of(from, to, edge.path("relationType").asText()))) {
        throw new IOException("Invalid research relation: " + from + " -> " + to);
      }
    }
  }

  record Report(String id, String slug, String title, String summary, String sourceName, String originalUrl,
                String publishedAt, List<String> keywords, List<String> regionTags, boolean regional) {}

  private static String normalize(String text) {
    return Normalizer.normalize(text, Normalizer.Form.NFKC).trim().toLowerCase(Locale.ROOT);
  }

  record Match(Report report, List<String> entities) {}

  static Map<String, Match> matchReports(ObjectNode template, List<Report> rows, Map<String, Match> previous) {
    Map<String, List<String>> names = new HashMap<>();
    for (var entity : template.path("entities")) {
      var terms = new LinkedHashSet<String>();
      terms.add(normalize(entity.path("name").asText()));
      entity.path("aliases").forEach(alias -> terms.add(normalize(alias.asText())));
      terms.removeIf(term -> term.length() < 2);
      names.put(entity.path("id").asText(), List.copyOf(terms));
    }
    var matches = new HashMap<String, Match>();
    for (var row : rows) {
      Match match = previous.get(row.id());
      if (match == null || !row.equals(match.report())) {
        String text = normalize(String.join("\n", row.title(), row.summary(), row.sourceName(),
            String.join(" ", row.keywords()), String.join(" ", row.regionTags())));
        var found = new ArrayList<String>();
        // Legacy news entity codes can identify a different organization with the same ID.
        names.forEach((id, aliases) -> {
          for (String term : aliases) if (text.contains(term)) { found.add(id); break; }
        });
        match = new Match(row, found);
      }
      if (matches.put(row.id(), match) != null) throw new IllegalArgumentException("Duplicate public article ID");
    }
    return matches;
  }

  static ObjectNode attachEvidence(ObjectNode template, List<Report> rows, Map<String, Match> matches, ObjectMapper json) {
    ObjectNode graph = template.deepCopy();
    ObjectNode articleIndex = graph.putObject("articleIndex");
    Map<String, BitSet> mentions = new HashMap<>();
    for (int i = 0; i < rows.size(); i++) {
      var row = rows.get(i);
      var ids = matches.get(row.id()).entities();
      for (String id : ids) mentions.computeIfAbsent(id, unused -> new BitSet()).set(i);
      if (!ids.isEmpty()) {
        articleIndex.putObject(row.id()).put("id", row.id()).put("slug", row.slug()).put("title", row.title())
            .put("sourceName", row.sourceName()).put("originalUrl", row.originalUrl()).put("publishedAt", row.publishedAt());
      }
    }
    for (var item : graph.withArray("entities")) {
      var entity = (ObjectNode) item;
      var hits = mentions.computeIfAbsent(entity.path("id").asText(), unused -> new BitSet());
      var ids = entity.putArray("relatedArticleIds");
      for (int i = hits.nextSetBit(0); i >= 0; i = hits.nextSetBit(i + 1)) ids.add(rows.get(i).id());
      entity.set("sourceRefs", researchRefs(entity.path("sourceRefs"), json));
    }
    for (var item : graph.withArray("edges")) {
      var edge = (ObjectNode) item;
      BitSet common = (BitSet) mentions.get(edge.path("sourceEntityId").asText()).clone();
      common.and(mentions.get(edge.path("targetEntityId").asText()));
      ArrayNode research = researchRefs(edge.path("evidenceRefs"), json);
      var refs = edge.putArray("evidenceRefs");
      var ids = edge.putArray("evidenceArticleIds");
      int weight = research.size();
      for (int i = common.nextSetBit(0); i >= 0 && ids.size() < 6; i = common.nextSetBit(i + 1)) {
        var row = rows.get(i);
        ids.add(row.id());
        refs.addObject().put("kind", "article").put("articleId", row.id()).put("title", row.title())
            .put("sourceLabel", row.sourceName()).put("url", row.originalUrl()).put("publishedAt", row.publishedAt());
        weight += row.regional() ? 2 : 1;
      }
      refs.addAll(research);
      edge.put("weight", weight);
    }
    return graph;
  }

  private static ArrayNode researchRefs(JsonNode refs, ObjectMapper json) {
    var result = json.createArrayNode();
    for (var ref : refs) if ("research".equals(ref.path("kind").asText())) result.add(ref);
    return result;
  }
}
