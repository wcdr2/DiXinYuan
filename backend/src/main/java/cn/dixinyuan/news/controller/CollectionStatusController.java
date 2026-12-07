package cn.dixinyuan.news.controller;

import cn.dixinyuan.news.entity.CrawlRunEntity;
import cn.dixinyuan.news.mapper.CrawlRunMapper;
import cn.dixinyuan.news.support.TimeSupport;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class CollectionStatusController {
  private final CrawlRunMapper mapper;
  public CollectionStatusController(CrawlRunMapper mapper) { this.mapper = mapper; }

  @GetMapping("/api/v1/collection-status")
  public Map<String, String> status() {
    var rows = mapper.selectList(new LambdaQueryWrapper<CrawlRunEntity>().orderByDesc(CrawlRunEntity::getStartedAt).last("LIMIT 1"));
    Map<String, String> result = new LinkedHashMap<>();
    if (rows.isEmpty()) { result.put("status", "unknown"); return result; }
    var run = rows.getFirst();
    result.put("status", run.getStatus());
    result.put("startedAt", TimeSupport.toIsoString(run.getStartedAt()));
    result.put("finishedAt", TimeSupport.toIsoString(run.getFinishedAt()));
    return result;
  }
}
