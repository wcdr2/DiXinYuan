export const portals = [
  {
    title: { zh: "新闻资讯", en: "News archive" },
    summary: { zh: "跟踪公开动态", en: "Follow public reporting" },
    icon: "news",
    path: "/news",
  },
  {
    title: { zh: "热点词云", en: "Word cloud" },
    summary: { zh: "发现主题线索", en: "Discover themes" },
    icon: "cloud",
    path: "/word-cloud",
  },
  {
    title: { zh: "产业链", en: "Industry chain" },
    summary: { zh: "梳理上下游结构", en: "Trace the value chain" },
    icon: "layers",
    path: "/industry-chain",
  },
  {
    title: { zh: "专题地图", en: "Thematic map" },
    summary: { zh: "进入城市观察", en: "Explore by city" },
    icon: "pin",
    path: "/map?region=guangxi",
  },
  {
    title: { zh: "知识图谱", en: "Knowledge graph" },
    summary: { zh: "探索实体与关系", en: "Inspect relationships" },
    icon: "graph",
    path: "/knowledge-graph",
  },
  {
    title: { zh: "来源说明", en: "Source notes" },
    summary: { zh: "追溯原文与依据", en: "Trace the evidence" },
    icon: "source",
    path: "/sources",
  },
] as const;

export const roles = [
  {
    title: { zh: "公众用户", en: "Public readers" },
    summary: { zh: "快速了解产业动态与研究内容", en: "Get up to speed on industry news." },
    icon: "people",
    detail: { zh: "从近期报道开始阅读，按地区或关键词缩小范围。", en: "Start with recent reporting, then narrow the archive by place or keyword." },
    action: { zh: "浏览新闻", en: "Browse the news" },
    path: "/news",
  },
  {
    title: { zh: "研究机构", en: "Researchers" },
    summary: { zh: "浏览公开信息与分析视图", en: "Examine public evidence and analysis." },
    icon: "bank",
    detail: { zh: "从城市进入知识图谱，查看机构之间的关系，再沿来源链接核对材料。", en: "Open a city graph, inspect its relationships and follow the source references." },
    action: { zh: "进入知识图谱", en: "Explore the graph" },
    path: "/knowledge-graph",
  },
  {
    title: { zh: "地方产业观察者", en: "Regional observers" },
    summary: { zh: "关注区域产业线索与变化", en: "Follow regional signals and change." },
    icon: "chart",
    detail: { zh: "在专题地图中选定城市，联读该地的企业、政策与技术报道。", en: "Select a city and explore its business, policy and technology coverage." },
    action: { zh: "打开专题地图", en: "Open the map" },
    path: "/map?region=guangxi",
  },
  {
    title: { zh: "项目型用户", en: "Project teams" },
    summary: { zh: "围绕具体议题快速浏览", en: "Explore a specific project topic." },
    icon: "layers",
    detail: { zh: "从产业链环节查看关联报道，定位支持项目判断的材料。", en: "Follow an industry stage to the reporting behind a project decision." },
    action: { zh: "查看产业链", en: "Open the industry chain" },
    path: "/industry-chain",
  },
] as const;

export const steps = [
  {
    title: { zh: "白名单抓取", en: "Allowlisted collection" },
    detail: { zh: "从已配置并启用的来源发现公开报道，保留来源与原始链接。", en: "Discover reports from enabled, approved sources and retain the original links." },
  },
  {
    title: { zh: "清洗标准化", en: "Normalization" },
    detail: { zh: "整理标题、摘要、来源与发布时间，形成可检索的新闻记录。", en: "Normalize titles, abstracts, publishers and publication times into searchable records." },
  },
  {
    title: { zh: "去重分类", en: "Deduplication" },
    detail: { zh: "按已有记录识别重复内容，区分企业动态、政策观察和技术进展。", en: "Identify existing reports and organize coverage into business, policy and technology." },
  },
  {
    title: { zh: "关键词抽取", en: "Keywords" },
    detail: { zh: "提取主题词，归并可识别的别名，为关键词检索和词云统计提供依据。", en: "Extract topic terms and resolve known aliases for search and word-cloud analysis." },
  },
  {
    title: { zh: "详情页生成", en: "Article pages" },
    detail: { zh: "将公开记录呈现为站内详情，保留发布时间、来源和原文入口。", en: "Present each public record with its date, publisher and a link back to the original." },
  },
  {
    title: { zh: "词云与图谱刷新", en: "Analysis updates" },
    detail: { zh: "按时间窗口重新统计词云，结合公开新闻更新已有研究图谱的关联依据。", en: "Recount terms in each time window and update the evidence attached to research-graph relationships." },
  },
] as const;

export const layers = [
  {
    title: { zh: "产业研究", en: "Industry research" },
    detail: { zh: "沿产业链查看各环节的报道和证据，观察上下游之间的联系。", en: "Trace reporting and evidence across stages of the industrial value chain." },
    action: { zh: "进入产业链", en: "Explore the industry chain" },
    path: "/industry-chain",
    y: 10.5,
    clip: "polygon(53% 11%,65% 1%,90% 1%,89% 15%,73% 24%,53% 16%)",
  },
  {
    title: { zh: "空间视角", en: "Spatial perspective" },
    detail: { zh: "按城市组织公开信息，在专题地图上比较区域动态。", en: "Read public information by city and compare regional coverage on the thematic map." },
    action: { zh: "进入专题地图", en: "Explore the map" },
    path: "/map?region=guangxi",
    y: 19.7,
    clip: "polygon(53% 20%,71% 12%,90% 7%,91% 19%,72% 30%,53% 23%)",
  },
  {
    title: { zh: "公开信息", en: "Public records" },
    detail: { zh: "从新闻记录回到发布机构和原文，核对研究线索的来源。", en: "Follow an article back to its publisher and the original release." },
    action: { zh: "查看新闻资料", en: "Browse the archive" },
    path: "/news",
    y: 28.4,
    clip: "polygon(53% 29%,72% 19%,91% 12%,91% 25%,73% 34%,54% 34%)",
  },
] as const;

export const cities = [
  {
    title: { zh: "桂林", en: "Guilin" },
    region: "guilin",
    x: 77.9,
    y: 40,
    detail: { zh: "生态保护、文旅空间与遥感监测", en: "Ecology, tourism and remote sensing" },
  },
  {
    title: { zh: "柳州", en: "Liuzhou" },
    region: "liuzhou",
    x: 69.7,
    y: 49.8,
    detail: { zh: "制造业协同、园区数字化与低空应用", en: "Manufacturing, industrial parks and low-altitude applications" },
  },
  {
    title: { zh: "南宁", en: "Nanning" },
    region: "nanning",
    x: 63.9,
    y: 66.1,
    detail: { zh: "自然资源治理、产业园区与数据平台", en: "Natural resources, industrial parks and data platforms" },
  },
  {
    title: { zh: "北海", en: "Beihai" },
    region: "beihai",
    x: 69.9,
    y: 82.8,
    detail: { zh: "海洋地理信息、海岸带治理与沿海服务", en: "Marine geoinformation, coastal management and services" },
  },
] as const;

export const metrics = [
  {
    title: { zh: "新闻资料", en: "Public articles" },
    detail: { zh: "当前新闻库中可公开访问的报道总数。", en: "Reports currently available in the public news archive." },
    action: { zh: "查看新闻资料库", en: "Open the news archive" },
    path: "/news",
  },
  {
    title: { zh: "启用来源", en: "Enabled sources" },
    detail: { zh: "纳入采集白名单且当前启用的来源。", en: "Enabled sources on the collection allowlist." },
    action: { zh: "查看来源说明", en: "Explore source notes" },
    path: "/sources",
  },
  {
    title: { zh: "广西相关", en: "Guangxi-related" },
    detail: { zh: "带有广西相关标记的公开报道，每篇只计一次。", en: "Public articles marked as Guangxi-related, counted once per article." },
    action: { zh: "浏览广西报道", en: "Browse Guangxi reporting" },
    path: "/news?guangxi=only",
  },
  {
    title: { zh: "图谱关系", en: "Graph relations" },
    detail: { zh: "当前研究图谱快照中的真实关系，图形布局使用的辅助连线不计入。", en: "Relationships in the research-graph snapshot. Layout guides are excluded." },
    action: { zh: "查看知识图谱", en: "Open the graph" },
    path: "/knowledge-graph",
  },
] as const;
