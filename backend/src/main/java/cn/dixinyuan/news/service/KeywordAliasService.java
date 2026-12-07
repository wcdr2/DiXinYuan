package cn.dixinyuan.news.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class KeywordAliasService {
  private final JsonNode groups;
  public KeywordAliasService(@Value("${app.import-root}") String root, ObjectMapper mapper) throws java.io.IOException {
    Path path = Path.of(root, "config", "keyword-aliases.json");
    if (java.nio.file.Files.exists(path)) groups = mapper.readTree(path.toFile());
    else try (var stream = new org.springframework.core.io.ClassPathResource("config/keyword-aliases.json").getInputStream()) {
      groups = mapper.readTree(stream);
    }
  }
  public List<String> terms(String keyword) {
    if (keyword == null || keyword.isBlank()) return List.of();
    String normalized = keyword.trim().toLowerCase(Locale.ROOT).replaceAll("\\s+", " ");
    for (JsonNode group : groups) {
      List<String> aliases = new ArrayList<>();
      group.path("aliases").forEach(value -> aliases.add(value.asText()));
      if (group.path("id").asText().equals(normalized) || aliases.contains(normalized)) return aliases;
    }
    return List.of(normalized);
  }
}
