package cn.dixinyuan.news.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import cn.dixinyuan.news.mapper.NewsMapper;
import cn.dixinyuan.news.dto.ArticleRowDto;
import cn.dixinyuan.news.support.JsonSupport;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;

class NewsQueryPaginationTest {
  @Test void loadsBeyondTwoThousandAndKeepsRangeAndKeywordAliases() throws Exception {
    NewsMapper mapper = mock(NewsMapper.class);
    var json = new ObjectMapper();
    var service = new NewsQueryService(mapper, new JsonSupport(json), new KeywordAliasService("../datasets", json), "2024-01-01T00:00:00");
    when(mapper.selectCurrentArticleRows(any(),any(),any(),any(),any(),any(),any(),any(),anyInt(),anyInt(),any(),any()))
      .thenAnswer(call -> {
        int offset = call.getArgument(9), limit = call.getArgument(8);
        return IntStream.range(offset, Math.min(offset + limit, 2001)).mapToObj(i -> {
          var row = new ArticleRowDto(); row.setId("news-"+i);
          row.setPublishedAt(LocalDateTime.of(2026,11,15,12,0)); row.setKeywordsJson("[]");
          row.setRegionTagsJson("[]"); row.setEntityIdsJson("[]"); return row;
        }).toList();
      });
    assertThat(service.loadCurrentArticles()).hasSize(2001).extracting(a -> a.id()).contains("news-2000");
    service.page(null, "technology", null, null, null, "latest", 1, 24, "2026-11-01", "2026-11-30", "en", "remote-sensing");
    verify(mapper).countCurrentArticleRows(eq(""),eq("technology"),isNull(),isNull(),isNull(),eq("en"),
      eq(List.of("遥感","remote sensing","remote-sensing")),eq(LocalDateTime.of(2026,11,1,0,0)),eq(LocalDateTime.of(2026,12,1,0,0).minusNanos(1000)));
  }
}
