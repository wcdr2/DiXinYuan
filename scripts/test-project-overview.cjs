const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");
const { test } = require("node:test");

const moduleText = ts.transpileModule(fs.readFileSync("lib/project-overview.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

test("overview keeps independent, dated readings across updates and outages", async () => {
  const date = "2026-12-06T09:00:00Z";
  const data = {
    coverage: { counts: { articles: 3, guangxi: 1, publishers: 2, sources: 5 }, checkedAt: date },
    graph: { edges: 7, revision: "a", generatedAt: date },
  };
  const archive = {
    getArticles: () => [{ isGuangxiRelated: true, sourceName: "A" }],
    getSources: () => [{ isActive: true, whitelistEntityId: "A" }, { isActive: true }, { isActive: false }],
    getGraphDataset: () => ({ edges: ["edge"] }),
  };
  let now = Date.parse(date);
  let calls = 0;
  const context = {
    exports: {}, console: { warn() {} }, process: { env: { JAVA_API_BASE_URL: "http://test.invalid" } },
    require: id => id === "./data" ? archive : {}, AbortSignal,
    Date: class extends Date { static now() { return now; } },
    fetch: async url => {
      calls++;
      const payload = data[url.split("/").pop()];
      return { ok: !!payload, json: async () => structuredClone(payload) };
    },
  };
  vm.runInNewContext(moduleText, context);
  const read = context.exports.getProjectOverview;
  const [first, concurrent] = await Promise.all([read(), read()]);
  assert.equal(first, concurrent);
  assert.equal(calls, 2);
  assert.equal(first.coverage.status, "live");
  assert.equal(first.graph.data.revision, "a");

  // A new Guangxi report and one disabled source are visible on the next check.
  now += 60_000;
  data.coverage.counts = { articles: 4, guangxi: 2, publishers: 2, sources: 4 };
  data.graph = null;
  const partial = await read();
  assert.equal(partial.coverage.data.articles, 4);
  assert.equal(partial.coverage.data.guangxi, 2);
  assert.equal(partial.coverage.data.sources, 4);
  assert.equal(partial.graph.status, "stale");
  assert.equal(partial.graph.checkedAt, first.graph.checkedAt);
  assert.equal(partial.graph.data.edges, 7);

  // Withdrawn articles and a genuinely empty graph remain valid zero counts.
  now += 60_000;
  data.coverage.counts = { articles: 0, guangxi: 0, publishers: 0, sources: 4 };
  data.graph = { edges: 0, revision: "b", generatedAt: date };
  const restored = await read();
  assert.equal(restored.coverage.data.articles, 0);
  assert.equal(restored.graph.status, "live");
  assert.equal(restored.graph.data.edges, 0);
  assert.equal(restored.graph.data.revision, "b");

  // Cold start without a live reading must identify the bundled archive.
  context.process.env.DISABLE_BACKEND_FETCH = "1";
  const cold = { ...context, projectOverviewCache: undefined, exports: {} };
  vm.runInNewContext(moduleText, cold);
  const offline = await cold.exports.getProjectOverview();
  assert.equal(offline.coverage.status, "archive");
  assert.equal(offline.coverage.checkedAt, null);
  assert.equal(offline.coverage.data.sources, 1);
  assert.equal(offline.graph.status, "archive");
  assert.equal(offline.graph.data.edges, 1);
});
