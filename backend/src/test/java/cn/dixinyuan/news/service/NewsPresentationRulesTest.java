package cn.dixinyuan.news.service;

import static org.assertj.core.api.Assertions.assertThat;
import org.junit.jupiter.api.Test;

class NewsPresentationRulesTest {
  @Test void preservesMeaningfulHyphensAndOnlyRemovesKnownSourceSuffix() {
    assertThat(NewsCleaningService.cleanTitle("GIS-powered mapping - Test Source", "Test Source")).isEqualTo("GIS-powered mapping");
    assertThat(NewsCleaningService.cleanTitle("北斗-遥感协同平台 | 新一代技术", "测试来源")).isEqualTo("北斗-遥感协同平台 | 新一代技术");
  }
  @Test void skipsSiteNameAndDateWhenChoosingTitle() {
    assertThat(SourceCrawlerService.chooseArticleTitle("测试协会", "测试协会", "2026年11月16", "关于印发遥感应用行动意见的通知"))
        .isEqualTo("关于印发遥感应用行动意见的通知");
  }
  @Test void detectsPolicyIntentBeforeCountingTechnologyTerms() {
    assertThat(NewsCleaningService.classifyArticle("九部门联合印发关于实施人工智能+城市治理行动的意见", "技术系统平台模型算法数据遥感测绘北斗GIS数字孪生"))
        .isEqualTo("policy");
  }
  @Test void doesNotInventNationalCoverage() {
    assertThat(NewsCleaningService.regionTags("Remote sensing platform update")).containsExactly("未确定");
    assertThat(NewsCleaningService.regionTags("南宁和桂林开展测绘合作")).containsExactly("南宁", "桂林");
  }
  @Test void excludesPageChromeAndKeepsArticleText() {
    String body = NewsBodyTextSupport.extractBodyTextFromHtml("<nav><p>导航网站长期提供大量遥感测绘相关文章链接以及其他内容</p></nav><article><p>广西遥感平台正式上线，支持自然资源监测及测绘业务发展。</p><p>该平台将持续服务多个城市，提供稳定的数据查询和专题分析能力。</p></article><footer><p>网站版权和联系方式以及其他站点服务介绍内容</p></footer>");
    assertThat(body).contains("广西遥感平台正式上线").doesNotContain("版权", "导航网站");
  }
  @Test void truncatesAtSentenceBoundary() {
    String sentence = "The GIS platform supports remote sensing applications. ";
    String summary = NewsBodyTextSupport.completeExcerpt(sentence.repeat(10), 260);
    assertThat(summary).hasSizeLessThanOrEqualTo(260).endsWith(".");
  }
  @Test void omitsBrokenFormAppendedToArchivedSummary() {
    String summary = "The report examines enterprise GIS.";
    assertThat(NewsBodyTextSupport.publicSummary(summary + " Type this numbers ' + number + ' *")).isEqualTo(summary);
    assertThat(NewsBodyTextSupport.publicSummary(summary)).isEqualTo(summary);
  }
}
