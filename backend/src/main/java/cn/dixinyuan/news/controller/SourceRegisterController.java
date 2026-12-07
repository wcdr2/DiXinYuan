package cn.dixinyuan.news.controller;

import cn.dixinyuan.news.dto.CrawlLogDto;
import cn.dixinyuan.news.dto.SourceDto;
import cn.dixinyuan.news.mapper.NewsMapper;
import cn.dixinyuan.news.service.LogQueryService;
import cn.dixinyuan.news.service.SourceQueryService;
import cn.dixinyuan.news.support.TimeSupport;
import com.fasterxml.jackson.databind.JsonNode;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/sources/register")
public class SourceRegisterController {
  public record Entry(String id, String name, String type, String siteUrl, String trustLevel,
                      String whitelistEntityId, String entry) {
    static Entry from(SourceDto source) {
      JsonNode rule = source.crawlRule();
      String target = "";
      for (String key : List.of("entryUrl", "apiUrl", "feedUrls", "fallbackEntryUrls")) {
        JsonNode node = rule.path(key);
        String url = (node.isArray() ? node.path(0) : node).asText("");
        if (url.startsWith("https://") || url.startsWith("http://")) { target = url; break; }
      }
      return new Entry(source.id(), source.name(), source.type(), source.siteUrl(),
          source.trustLevel(), source.whitelistEntityId(), target);
    }
  }

  public record Run(String id, String status, String startedAt, String finishedAt) {}
  public record Index(List<Entry> sources, Run run, List<CrawlLogDto> logs, String checkedAt) {}
  public record Headline(String id, String slug, String title, String publishedAt, String originalUrl) {}
  public record Headlines(long total, List<Headline> items) {}

  private final SourceQueryService sources;
  private final LogQueryService logs;
  private final NewsMapper news;
  private final LocalDateTime minimum;

  public SourceRegisterController(SourceQueryService sources, LogQueryService logs, NewsMapper news,
      @Value("${app.news-min-published-at:2024-01-01T00:00:00}") String minimum) {
    this.sources = sources;
    this.logs = logs;
    this.news = news;
    this.minimum = LocalDateTime.parse(minimum);
  }

  @GetMapping
  @Transactional(readOnly = true, isolation = org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
  public Index index() {
    var rows = sources.list().stream().map(Entry::from).toList();
    var latest = logs.latestRun();
    if (latest == null) return new Index(rows, null, List.of(), Instant.now().toString());
    var run = new Run(latest.getId().toString(), latest.getStatus(),
        TimeSupport.toIsoString(latest.getStartedAt()), TimeSupport.toIsoString(latest.getFinishedAt()));
    return new Index(rows, run, logs.forRun(latest.getId()), Instant.now().toString());
  }

  @GetMapping("/runs/{id}")
  public List<CrawlLogDto> runLogs(@PathVariable long id) {
    return logs.forRun(id);
  }

  @GetMapping("/{code}/headlines")
  public Headlines headlines(@PathVariable String code) {
    var rows = news.selectSourceHeadlines(code, minimum, LocalDateTime.now(ZoneId.of("Asia/Taipei")));
    var items = rows.stream().map(row -> new Headline(row.id(), row.slug(), row.title(),
        TimeSupport.toIsoString(row.publishedAt()), row.originalUrl())).toList();
    return new Headlines(rows.isEmpty() ? 0 : rows.getFirst().total(), items);
  }
}
