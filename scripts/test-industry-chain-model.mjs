import assert from "node:assert/strict";
import test from "node:test";
import { buildIndustryChainDataset } from "../lib/industry-chain-model.mjs";

function story(id, title = "北斗终端与测绘装备 " + id) {
  return {
    id, slug: id, title, summary: "", sourceName: "测试通讯社",
    publishedAt: "2026-12-01T08:00:00Z", keywords: [], category: "technology",
  };
}

test("new evidence beyond 30 reports affects the full stage, dashboard and forecast", () => {
  const catalog = Array.from({ length: 30 }, (_, i) => story(String(i)));
  const before = buildIndustryChainDataset(catalog);
  const after = buildIndustryChainDataset([...catalog, story("new")]);
  assert.equal(after.dashboard.enterpriseCount, 31);
  const stage = after.stages.find(s => s.id === "core-hardware");
  assert.equal(stage.evidenceCount, 31);
  assert.ok(stage.articleIds.includes("new"));
  assert.ok(after.dashboard.scaleAmount > before.dashboard.scaleAmount);
  assert.match(after.forecast.summaryZh, /31 篇/);
  assert.ok(after.evidenceArticles.length <= 36);
});

test("edits and duplicate headlines do not inflate the matched sample", () => {
  const news = story("first");
  const duplicate = { ...news, id: "duplicate" };
  const original = buildIndustryChainDataset([news, duplicate]);
  assert.equal(original.dashboard.enterpriseCount, 1);
  const edited = buildIndustryChainDataset([story(news.id, "一般简讯"), duplicate]);
  assert.equal(edited.dashboard.enterpriseCount, 1);
  assert.deepEqual(edited.stages.find(s => s.id === "core-hardware").articleIds, ["duplicate"]);
});

test("a valid empty catalog produces no evidence or forecast trajectory", () => {
  const empty = buildIndustryChainDataset([]);
  assert.equal(empty.dashboard.enterpriseCount, 0);
  assert.equal(empty.dashboard.forecastScaleAmount, 0);
  assert.equal(empty.dashboard.healthIndex, 0);
  assert.deepEqual(empty.dashboard.trendSeries, []);
  assert.deepEqual(empty.dashboard.driverWeights, []);
  assert.match(empty.forecast.summaryZh, /证据不足/);
});
