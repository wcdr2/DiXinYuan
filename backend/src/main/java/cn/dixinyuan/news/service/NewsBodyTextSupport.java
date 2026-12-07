package cn.dixinyuan.news.service;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;

public final class NewsBodyTextSupport {
  private static final int MAX_BODY_TEXT_LENGTH = 20000;
  private static final int MAX_SUMMARY_LENGTH = 260;

  private NewsBodyTextSupport() {}

  // Older summaries can end with the source site's broken captcha prompt.
  public static String publicSummary(String value) {
    if (value == null) return null;
    int form = value.indexOf("Type this numbers ' + number + '");
    return form > 0 ? value.substring(0, form).stripTrailing() : value;
  }

  public static String extractBodyText(Document doc) {
    if (doc == null) {
      return "";
    }
    Document cleaned = doc.clone();
    cleaned.select("script, style, nav, header, footer, aside, form, [role=navigation], .breadcrumb, .related, .share, .copyright").remove();
    Element container = cleaned.selectFirst("[class*=TRS_Editor], .article-content, .article_content, #article-content, #zoom, article, [itemprop=articleBody]");
    if (container == null) {
      container = cleaned.select("main, [id*=content], [class*=content]").stream()
          .filter(element -> element.text().length() >= 40)
          .max(java.util.Comparator.comparingInt(element -> element.select("p").stream()
              .filter(paragraph -> paragraph.select("a").text().length() < paragraph.text().length() / 2)
              .mapToInt(paragraph -> paragraph.text().length()).sum())).orElse(cleaned.body());
    }
    if (container == null) return "";
    String paragraphs = container.select("p").stream()
        .filter(element -> element.select("a").text().length() < Math.max(1, element.text().length() / 2))
        .map(Element::text).map(NewsCleaningService::cleanText)
        .filter(text -> text.length() >= 20).distinct().collect(java.util.stream.Collectors.joining(" "));
    String bodyText = paragraphs.isBlank() ? NewsCleaningService.cleanText(container.text()) : paragraphs;
    return truncate(bodyText);
  }

  public static String extractBodyTextFromHtml(String html) {
    if (html == null || html.isBlank()) {
      return "";
    }
    return extractBodyText(Jsoup.parse(html));
  }

  public static String chooseSummaryFromBodyText(String bodyText) {
    String text = NewsCleaningService.cleanText(publicSummary(bodyText));
    if (text.isBlank()) {
      return "";
    }
    for (String sentence : text.split("(?<=[。！？.!?])\\s*")) {
      String candidate = NewsCleaningService.cleanText(sentence);
      if (candidate.length() >= 12 && NewsCleaningService.hasRequiredSummaryTerm(candidate)) {
        return snippetAroundRequiredTerm(candidate);
      }
    }
    if (NewsCleaningService.hasRequiredSummaryTerm(text)) {
      return snippetAroundRequiredTerm(text);
    }
    return "";
  }

  public static boolean isSummaryFromBody(String summary, String bodyText) {
    String cleanSummary = normalizeForContainment(summary);
    String cleanBody = normalizeForContainment(bodyText);
    return !cleanSummary.isBlank() && !cleanBody.isBlank() && cleanBody.contains(cleanSummary);
  }

  public static String bodyTextFromPayload(Map<String, Object> payload) {
    if (payload == null || payload.isEmpty()) {
      return "";
    }
    Object bodyText = payload.get("bodyText");
    return bodyText == null ? "" : NewsCleaningService.cleanText(String.valueOf(bodyText));
  }

  public static List<String> requiredTermsIn(String text) {
    String value = text == null ? "" : text;
    return NewsCleaningService.REQUIRED_SUMMARY_TERMS.stream()
        .filter(value::contains)
        .toList();
  }

  private static String snippetAroundRequiredTerm(String text) {
    String value = NewsCleaningService.cleanText(text);
    if (value.length() <= MAX_SUMMARY_LENGTH) {
      return value;
    }
    int firstIndex = NewsCleaningService.REQUIRED_SUMMARY_TERMS.stream()
        .mapToInt(value::indexOf)
        .filter(index -> index >= 0)
        .min()
        .orElse(0);
    int start = Math.max(0, firstIndex - 90);
    // Start at a sentence boundary when possible, never in the middle of an English word.
    int boundary = Math.max(value.lastIndexOf('。', firstIndex), value.lastIndexOf('.', firstIndex));
    if (boundary >= 0 && firstIndex - boundary < MAX_SUMMARY_LENGTH / 2) start = boundary + 1;
    else start = 0;
    return completeExcerpt(value.substring(start), MAX_SUMMARY_LENGTH);
  }

  public static String completeExcerpt(String text, int max) {
    String value = NewsCleaningService.cleanText(text);
    if (value.length() <= max) return value;
    String prefix = value.substring(0, max);
    int end = Math.max(Math.max(prefix.lastIndexOf('。'), prefix.lastIndexOf('！')), Math.max(prefix.lastIndexOf('？'), prefix.lastIndexOf('.')));
    if (end >= max / 3) return prefix.substring(0, end + 1);
    int space = prefix.lastIndexOf(' ');
    return space > max / 2 ? prefix.substring(0, space).trim() : prefix;
  }

  private static String normalizeForContainment(String value) {
    return NewsCleaningService.cleanText(value)
        .replaceAll("\\s+", " ")
        .toLowerCase(Locale.ROOT);
  }

  private static String truncate(String value) {
    String text = NewsCleaningService.cleanText(value);
    return text.length() > MAX_BODY_TEXT_LENGTH ? text.substring(0, MAX_BODY_TEXT_LENGTH) : text;
  }
}
