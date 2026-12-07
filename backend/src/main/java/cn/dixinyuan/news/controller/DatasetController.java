package cn.dixinyuan.news.controller;

import cn.dixinyuan.news.service.DatasetQueryService;
import cn.dixinyuan.news.service.KnowledgeGraphService;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/datasets")
public class DatasetController {
  private final DatasetQueryService datasetQueryService;
  private final KnowledgeGraphService graphs;

  public DatasetController(DatasetQueryService datasetQueryService, KnowledgeGraphService graphs) {
    this.datasetQueryService = datasetQueryService;
    this.graphs = graphs;
  }

  @GetMapping("/summary")
  public JsonNode summary() {
    return datasetQueryService.latest("summary");
  }

  @GetMapping("/word-cloud")
  public JsonNode wordCloud() {
    return datasetQueryService.latest("word-cloud");
  }

  @GetMapping("/map")
  public JsonNode map() {
    return datasetQueryService.latest("map");
  }

  @GetMapping("/industry-chain")
  public JsonNode industryChain() {
    return datasetQueryService.latest("industry-chain");
  }

  @GetMapping("/knowledge-graph")
  public ResponseEntity<JsonNode> knowledgeGraph() throws java.io.IOException {
    JsonNode snapshot = graphs.current();
    return ResponseEntity.ok().cacheControl(CacheControl.noCache())
        .eTag(snapshot.path("revision").asText()).body(snapshot);
  }
}
