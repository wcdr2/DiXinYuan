const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const {test} = require("node:test");

// Load the real routing and filter helpers with controlled data services.
function fixture() {
  const calls = [], pages = {all:103, guilin:17, "桂林":29, nanning:12, "南宁":23};
  const data = {archived:false};
  const modules = new Map(Object.entries({
    "server-only": {},
    "lib/backend-data": {getRuntimeArticlePage: async (filters,fresh,onArchive) => {
      assert.equal(fresh,true);
      assert.deepEqual([filters.page,filters.pageSize],[1,1]);
      calls.push(filters);
      if (data.archived) onArchive();
      return {content:[],totalElements:pages[filters.query || filters.region || "all"] ?? 0};
    }},
    "lib/knowledge-graph-runtime": {getGraphSnapshot:async()=>({revision:"example",entities:[1,2,3],edges:[1]})},
    "lib/source-register-runtime": {registerForAssistant:async()=>({sources:[{type:"government"}],localSources:[],origin:"live"})},
  }));
  function load(id) {
    if (modules.has(id)) return modules.get(id);
    if (id.endsWith(".json")) return JSON.parse(fs.readFileSync(id,"utf8"));
    const src=ts.transpileModule(fs.readFileSync(id+".ts","utf8"),{
      compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true},
    }).outputText;
    const exports={};
    new Function("exports","require",src)(exports, name => load(name.startsWith("@/") ? name.slice(2) :
      name.startsWith(".") ? path.posix.normalize(path.posix.join(path.posix.dirname(id),name)) : name));
    modules.set(id,exports);
    return exports;
  }
  const {getSiteFacts}=load("lib/ai/site-facts");
  const ask=(questions,pathname="/zh",search="")=>getSiteFacts({locale:"zh",pathname,search,
    messages:[questions].flat().map(content=>({role:"user",content}))});
  return {ask,pages,data,calls};
}

test("site-wide and city questions use the published total, with verifiable scopes", async()=>{
  const {ask,pages,data}=fixture();
  const total=await ask("当前新闻数量有少");
  assert.equal(total.direct,true);
  assert.match(total.summary,/103 篇/);
  assert.equal(total.references[0].href,"/zh/news");
  const city=await ask("当前桂林相关的新闻有多少");
  assert.deepEqual(city.references.map(r=>[r.detail,decodeURI(r.href)]),[
    ["17 篇","/zh/news?region=guilin"],["29 篇","/zh/news?query=桂林"],
  ]);
  pages.guilin=0; pages["桂林"]=30;
  const refreshed=await ask("桂林地区有多少篇报道？");
  assert.equal(refreshed.references.length,1);
  assert.match(refreshed.summary,/0 篇/);
  assert.match((await ask("有多少篇新闻提到“桂林”？")).summary,/30 篇/);
  data.archived=true;
  assert.match((await ask("当前新闻总数")).summary,/归档/);
});

test("follow-ups preserve the requested filters and never count unrecognised scopes as all news", async()=>{
  const {ask,calls}=fixture();
  await ask(["近 30 天有多少篇中文政策新闻？","那桂林呢？","那南宁呢？"]);
  assert.equal(calls[0].region,"nanning");
  assert.equal(calls[0].category,"policy");
  assert.equal(calls[0].language,"zh");
  assert.ok(calls[0].from && calls[0].to);
  await ask("当前筛选结果有多少篇？","/zh/news","region=guilin&keyword=gis&page=4");
  assert.equal(calls.at(-1).keyword,"gis");
  assert.equal(calls.at(-1).region,"guilin");
  await ask("全站共有多少篇新闻？","/zh/news","region=guilin");
  assert.equal(calls.at(-1).region,undefined);
  const before=calls.length;
  assert.match((await ask("2020年有多少篇新闻？")).summary,/明确/);
  assert.equal(calls.length,before);
  assert.equal(await ask("有哪些桂林新闻值得阅读？"),null);
  assert.equal(await ask("这篇新闻中提到多少家企业？"),null);
});

test("basic inventory questions use the source register and graph totals",async()=>{
  const {ask}=fixture();
  assert.match((await ask("目前有多少个启用来源？")).summary,/1 个来源/);
  assert.match((await ask("网站的数据源有几家？")).summary,/1 个来源/);
  assert.match((await ask("知识图谱中有多少个实体和关系？")).summary,/3 个实体、1 条关系/);
  assert.match((await ask("网站有哪些板块？")).summary,/新闻、词云/);
});
