package cn.dixinyuan.news.mapper;

import java.time.LocalDateTime;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

public interface ProjectOverviewMapper {
  record Counts(long articles, long guangxi, long publishers, long sources) {}

  @Select("""
      <script>
      SELECT COUNT(*) AS articles,
             COUNT(CASE WHEN v.is_guangxi_related = 1 THEN 1 END) AS guangxi,
             COUNT(DISTINCT s.name) AS publishers,
             (SELECT COUNT(*) FROM sources
               WHERE active = 1 AND whitelist_entity_id IS NOT NULL AND whitelist_entity_id &lt;&gt; '') AS sources
      """ + NewsMapper.VISIBLE_ARTICLES + "</script>")
  Counts current(@Param("minPublishedAt") LocalDateTime minimum, @Param("maxPublishedAt") LocalDateTime maximum);
}
