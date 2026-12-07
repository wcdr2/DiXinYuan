const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const ts = require('typescript');
const code = ts.transpileModule(fs.readFileSync('lib/news-insights.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true }
}).outputText;
const context = { exports: {}, require: () => require('../datasets/config/keyword-aliases.json'), Intl, Date, Map, Set, URLSearchParams };
vm.runInNewContext(code, context);
const { buildWordCloud, keywordIdentity, selectHomeStories, selectHomeGraphEvidence, validDate, wordNewsHref } = context.exports;
const article = (id, date, keywords, category = 'technology') => ({id, title: `A substantive story ${id}`, publishedAt:date, keywords, category, sourceName:`Source ${id}`, isGuangxiRelated:false});
const now = new Date('2026-12-04T10:00:00Z');
const data = [article('a','2026-11-04T16:00:00Z',['遥感','Remote Sensing','GIS']), article('b','2026-11-04T15:59:59Z',['遥感']), article('c','2026-12-04T09:00:00Z',['remote sensing'],'policy'), article('d','2026-12-05T00:00:00Z',['遥感'])];
const cloud = buildWordCloud(data,30,now);
assert.equal(cloud.from,'2026-11-05'); assert.equal(cloud.to,'2026-12-04'); assert.equal(cloud.sampleCount,2);
const remote = cloud.groups[0].items.find(i=>i.keywordId==='remote-sensing');
assert.equal(remote.articleCount,2); assert.equal(remote.previousCount,1);
assert.equal(cloud.groups.find(g=>g.category==='technology').items.find(i=>i.keywordId==='remote-sensing').articleCount,1);
const link = new URL(wordNewsHref('zh',remote),'http://localhost');
assert.equal(link.searchParams.get('from'),'2026-11-05'); assert.equal(link.searchParams.get('keyword'),'remote-sensing');
assert.equal(keywordIdentity(' GIS ').id,'gis'); assert.equal(validDate('2026-02-31'),undefined);
assert.equal(buildWordCloud([],7,now).sampleCount,0);
const pool = Array.from({length:40},(_,i)=>article(String(i),'2026-12-01T00:00:00Z',['GIS'],['enterprise','technology','policy'][i%3]));
pool.unshift({...pool[0],id:'bad',title:'2026年11月16'});
const chosen = selectHomeStories(pool,now); const ids = [...chosen.featured,...chosen.latest,...chosen.categories.flatMap(g=>g.items)].map(a=>a.id);
assert.equal(new Set(ids).size,ids.length); assert.ok(!ids.includes('bad'));
const focusPool = [
  {...article('routine','2026-12-04T08:00:00Z',['测绘'],'policy'),title:'关于测绘项目规划核验批前公示',isGuangxiRelated:true},
  {...article('local','2026-12-02T08:00:00Z',['北斗'],'policy'),title:'广西发布北斗产业应用行动方案',isGuangxiRelated:true},
  {...article('national','2026-12-04T08:00:00Z',['时空'],'policy'),title:'全国时空数据应用标准发布'},
  {...article('old','2026-07-24T08:00:00Z',['GIS'],'enterprise'),title:'广西地理信息产业重大突破',isGuangxiRelated:true},
  {...article('future','2026-12-05T08:00:00Z',['GIS']),title:'未来地理信息产业政策发布'},
];
const focus = selectHomeStories(focusPool,now);
assert.equal(focus.featured[0].id,'local');
assert.ok(!focus.featured.some(a=>a.id==='routine'));
assert.ok(![...focus.featured,...focus.latest,...focus.categories.flatMap(c=>c.items)].some(a=>['old','future'].includes(a.id)));
assert.equal(focus.categories.find(c=>c.category==='enterprise').items.length,0);
const graph = {entities:[
  {id:'stale',name:'Stale entity',relatedArticleIds:['missing']},
  {id:'verified',name:'Verified entity',relatedArticleIds:['local','local','missing'],regionIds:['gx','city']},
  {id:'inverse',name:'Inverse entity',relatedArticleIds:[]},
],regionScopes:[{id:'city',spatialScope:'city'}]};
const verified = selectHomeGraphEvidence(graph,focusPool.map(a=>({...a,entityIds:a.id==='national'?['inverse']:[]})));
assert.equal(verified.length,2); assert.ok(!verified.some(item=>item.entity.id==='stale'));
assert.equal(verified.find(item=>item.entity.id==='verified').evidence.length,1);
assert.equal(verified.find(item=>item.entity.id==='verified').region,'city');
console.log('Passed: date boundaries, future exclusion, aliases, article counts, category links, homepage deduplication, industry ranking, routine notice exclusion from focus, fresh-only columns, and resolved graph evidence.');

const chronicle = { exports: {}, require: () => context.exports, Intl, Date, Map, Set };
vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/word-chronicle.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
}).outputText, chronicle);
const { prepareChronicle, topicSummary, topicDetail } = chronicle.exports;
const rows = prepareChronicle([
  ...data, data[0], { ...article('e', '2026-12-04T09:30:00Z', ['GIS', 'Latest News', 'gis']), isGuangxiRelated: true },
  article('later-today', '2026-12-04T11:00:00Z', ['遥感'])
], 30, now);
const all = topicSummary(rows, 'all', false, 'zh');
assert.equal(all.current.length, 3);
assert.equal(all.previousCount, 1);
assert.ok(!all.topics.some(t => t.id === 'latest news'));
const selected = all.topics.find(t => t.id === 'remote-sensing');
assert.equal(selected.count, 2);
assert.equal(selected.previous, 1);
assert.equal(all.topics.find(t => t.id === 'gis').count, 2);
const detail = topicDetail(rows, all, selected.id);
assert.equal(detail.calendar.length, 30);
assert.equal(detail.calendar.reduce((n, day) => n + day.stories.length, 0), selected.count);
for (const day of detail.calendar) assert.equal(Object.values(day.byCategory).reduce((a,b) => a+b,0), day.stories.length);
assert.equal(detail.calendar[0].byCategory.technology, 1);
assert.equal(detail.calendar[29].byCategory.policy, 1);
assert.equal(detail.companions[0].id, 'gis');
assert.equal(detail.companions[0].shared, 1);
assert.equal(topicSummary(rows, 'technology', true, 'en').current.length, 1);
assert.equal(topicSummary(rows, 'enterprise', false, 'zh').topics.length, 0);
assert.equal(topicDetail(rows, topicSummary(rows, 'enterprise', false, 'zh')).peak.stories.length, 0);
console.log('Passed: chronicle article deduplication, term aliases, date and category totals, shared articles, empty windows and regional filtering.');
