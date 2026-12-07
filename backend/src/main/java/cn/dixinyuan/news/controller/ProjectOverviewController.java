package cn.dixinyuan.news.controller;

import cn.dixinyuan.news.mapper.ProjectOverviewMapper;
import cn.dixinyuan.news.service.KnowledgeGraphService;
import java.io.IOException;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/project-overview")
public class ProjectOverviewController {
  private final ProjectOverviewMapper mapper;
  private final KnowledgeGraphService graphs;
  private final LocalDateTime minimum;

  public ProjectOverviewController(ProjectOverviewMapper mapper, KnowledgeGraphService graphs,
      @Value("${app.news-min-published-at:2024-01-01T00:00:00}") String minimum) {
    this.mapper = mapper;
    this.graphs = graphs;
    this.minimum = LocalDateTime.parse(minimum);
  }

  public record Coverage(ProjectOverviewMapper.Counts counts, Instant checkedAt) {}
  public record Graph(int edges, String revision, String generatedAt) {}

  @GetMapping("/coverage")
  public Coverage coverage() {
    Instant now = Instant.now();
    return new Coverage(mapper.current(minimum, LocalDateTime.ofInstant(now, ZoneId.of("Asia/Taipei"))), now);
  }

  @GetMapping("/graph")
  public Graph graph() throws IOException {
    var graph = graphs.current();
    return new Graph(graph.required("edges").size(), graph.required("revision").asText(),
        graph.required("generatedAt").asText());
  }
}
