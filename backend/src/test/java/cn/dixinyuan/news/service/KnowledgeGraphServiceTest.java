package cn.dixinyuan.news.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;

class KnowledgeGraphServiceTest {
  private final ObjectMapper json = new ObjectMapper();
  private final String template = """
      {"regionScopes":[{"id":"guangxi"}],"taxonomy":{"elementClasses":[]},
       "entities":[{"id":"guangxi","name":"广西"},{"id":"guilin-industry-subject","name":"桂林理工大学",
         "aliases":["桂工"],"relatedArticleIds":["withdrawn"],"sourceRefs":[{"kind":"article","articleId":"withdrawn"}]}],
       "edges":[{"sourceEntityId":"guangxi","targetEntityId":"guilin-industry-subject","relationType":"related",
         "evidenceArticleIds":["withdrawn"],"evidenceRefs":[{"kind":"article","articleId":"withdrawn"},{"kind":"research","id":"study"}]}]}
      """;

  private KnowledgeGraphService.Report report(String title) {
    return new KnowledgeGraphService.Report("news1", "slug", title, "", "媒体", "https://example.org", "2026-01-01",
        List.of(), List.of("广西"), true);
  }

  @Test void additionsEditsAndWithdrawalsReplaceOnlyNewsEvidence() throws Exception {
    var base = (ObjectNode) json.readTree(template);
    KnowledgeGraphService.validate(base);
    var rows = List.of(report("桂工完成测绘"));
    var first = KnowledgeGraphService.matchReports(base, rows, Map.of());
    assertThat(KnowledgeGraphService.matchReports(base, rows, first).get("news1")).isSameAs(first.get("news1"));
    var added = KnowledgeGraphService.attachEvidence(base, rows, first, json);
    assertThat(added.at("/edges/0/evidenceArticleIds/0").asText()).isEqualTo("news1");
    assertThat(added.at("/entities/1/relatedArticleIds/0").asText()).isEqualTo("news1");
    assertThat(added.at("/articleIndex/news1/title").asText()).isEqualTo("桂工完成测绘");
    assertThat(added.toString()).doesNotContain("withdrawn");
    var updated = List.of(report("桂林旅游股份有限公司完成测绘"));
    var edited = KnowledgeGraphService.attachEvidence(base, updated, KnowledgeGraphService.matchReports(base, updated, first), json);
    assertThat(edited.at("/entities/1/relatedArticleIds").size()).isZero();
    assertThat(edited.at("/edges/0/evidenceArticleIds").size()).isZero();
    var removed = KnowledgeGraphService.attachEvidence(base, List.of(), KnowledgeGraphService.matchReports(base, List.of(), first), json);
    assertThat(removed.path("articleIndex").size()).isZero();
    assertThat(removed.at("/edges/0/evidenceRefs/0/id").asText()).isEqualTo("study");
    assertThat(base.toString()).contains("withdrawn");
  }

  @Test void danglingEndpointsCannotPublish() throws Exception {
    var bad = (ObjectNode) json.readTree(template);
    ((ObjectNode) bad.at("/edges/0")).put("targetEntityId", "missing");
    assertThatThrownBy(() -> KnowledgeGraphService.validate(bad)).isInstanceOf(IOException.class);
  }
}
