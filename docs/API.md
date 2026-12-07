# API 文档

## 对外查询

后端默认地址为 `http://localhost:8080`。下表的路径以 `/api/v1` 开头。返回的示例数值取决于当前数据库。

| 方法和路径 | 用途 |
| --- | --- |
| `GET /health` | 服务状态 |
| `GET /news/page` | 正式新闻列表，支持检索、分页与独立总数 |
| `GET /news/{slugOrId}` | 单条公开新闻，找不到时返回 404 |
| `GET /news?limit=60` | 兼容旧客户端的数组接口，最多返回 2,000 条 |
| `GET /sources` | 启用且绑定机构的来源数组 |
| `GET /sources/register` | 来源目录、最近轮次及其日志 |
| `GET /sources/register/{code}/headlines` | 该来源的公开新闻总数及最近报道 |
| `GET /sources/register/runs/{id}`、`GET /logs/latest` | 读取指定轮次或最新一轮的来源日志 |
| `GET /collection-status` | 最近任务状态及起止时间 |
| `GET /project-overview/coverage`、`GET /project-overview/graph` | 公开新闻覆盖、启用来源与图谱规模，各自附时间或版本 |
| `GET /datasets/summary`、`/datasets/map`、`/datasets/word-cloud`、`/datasets/industry-chain` | 后端保存的派生快照，页面的当前时间窗和模型可进一步从公开新闻计算 |
| `GET /datasets/knowledge-graph` | 完整研究图谱，含结构版本、证据版本与文章索引，支持 ETag 条件请求 |

### 新闻检索

```http
GET /api/v1/news/page?page=1&pageSize=24&region=guilin&category=technology&language=zh&sort=latest
```

- `page` 从 1 开始，`pageSize` 默认 24、最大 60。结果含 `content`、`page`、`pageSize`、`totalElements`、`totalPages`、`hasPrevious` 和 `hasNext`。站内统计读取 `totalElements`。
- `category` 接受 `enterprise`、`technology`、`policy`；`source` 传来源名称；`region` 传城市 ID 或地区标签；`guangxi=only` 限定广西相关新闻。
- `query` 匹配标题、摘要、来源、关键词与地区；`keyword` 按主题词与别名匹配。`from`、`to` 接受 `YYYY-MM-DD`，含首尾日期。`language` 可取 `zh` 或 `en`，`sort` 可取 `latest` 或 `oldest`。
- 文章字段包括 `id`、`slug`、`title`、`summary`、`sourceId`、`sourceName`、`originalUrl`、`publishedAt`、`language`、`category`、`keywords`、`regionTags`、`entityIds` 和 `isGuangxiRelated`。

## 前端服务端接口

以下路径位于 Next.js 服务（本地默认 3000 端口）。

| 路径 | 用途 |
| --- | --- |
| `GET /api/map/atlas` | 城市、区域新闻、关键词和图谱主体数。相同 `If-None-Match` 可返回 304 |
| `GET /api/knowledge-graph` | 查询版本；传 `entity`、`revision` 读取实体详情，可选 `region` 和逗号分隔的 `layers`。版本冲突返回 409 |
| `GET /api/industry-chain/revision` | 产业链分析版本与数据状态 |
| `POST /api/industry-chain/forecast` | JSON 提交 `locale` 和当前 `dataset`，返回 `forecast`。缺少模型配置时使用已有算法研判 |
| `GET /api/source-register` | 默认返回概览；可用 `q/type/region/page` 筛选，或以 `view=sources/entities/source/entity/logs/log` 查看目录及详情 |
| `GET /api/project-overview` | 新闻覆盖与图谱摘要，以及两者各自的数据状态 |
| `POST /api/ai-chat` | 默认 JSON，发送 `Accept: application/x-ndjson` 可接收 `evidence`、`text`、`done` 或 `error` 事件 |

站内问答请求示例：

```json
{
  "locale": "zh",
  "pathname": "/zh/assistant",
  "messages": [{ "role": "user", "content": "当前网站有多少篇新闻？" }]
}
```

返回的引用包含可打开的站内页面。需要生成式回答时，Next.js 服务端读取 `DEEPSEEK_API_KEY`、`DEEPSEEK_BASE_URL` 和 `DEEPSEEK_MODEL`。

## 内部抓取 API

所有内部 API 需要在请求头中包含 `X-Internal-Token`，值为 `application.yml` 中配置的 `app.internal-token`。

### 质量审计与严格验收

```http
POST /api/v1/internal/crawl/quality-audit
X-Internal-Token: <your-token>
Content-Type: application/json

{
  "verifyUrls": "true",
  "urlCheckLimit": "1000",
  "targetUniqueNews": "694"
}
```

该接口生成 `target/audit/quality-audit-{timestamp}.csv`，并返回唯一新闻验收结果。`qualifiedUniqueNews` 是合格口径，必须同时满足白名单来源、来源域名、日期范围、详情页可访问、摘要来自正文、正文强相关、摘要硬词等规则。

```json
{
  "targetUniqueNews": 694,
  "totalUniqueNews": 694,
  "qualifiedUniqueNews": 694,
  "missingToTarget": 0,
  "sourceNotWhitelistedCount": 0,
  "sourceUrlDomainMismatchCount": 0,
  "dateOutOfRangeCount": 0,
  "notDetailUrlCount": 0,
  "inaccessibleUrlCount": 0,
  "bodyMissingCount": 0,
  "summaryNotFromBodyCount": 0,
  "summaryRequiredTermMissingCount": 0,
  "bodyRelevanceFailedCount": 0,
  "zhCount": 390,
  "guangxiRelatedCount": 89,
  "verifiedAccessibleCurrentCount": 694,
  "urlCheckedCount": 694,
  "urlAccessibleCount": 694,
  "urlAccessibilityRate": 1.0,
  "sourceWhitelistCoverageRate": 1.0,
  "auditReportPath": "target/audit/quality-audit-20260509.csv"
}
```

2026-05-09 本地直接审计脚本 `scripts/audit-strict-news.js` 的结果为 `total=694`、`qualifiedUniqueNews=694`，日期、来源、来源域名、详情页、URL、正文、摘要和正文强相关违规均为 `0`；中文 `390` 条，广西相关 `89` 条。新华网、人民网、央视网、科技日报、中国新闻网、中国政府网已从来源名单移除，其新闻已物理删除。最终实时 URL 校验发现 5 条不可访问记录，已按规则物理删除；随后删除了 2 条分页列表页误入库记录。

### 回溯补量

```http
POST /api/v1/internal/crawl/backfill-until-target
X-Internal-Token: <your-token>
Content-Type: application/json

{
  "start": "2024-01-01T00:00:00",
  "end": "2026-05-02T23:59:59",
  "monthsPerWindow": "3",
  "maxWindows": "16",
  "targetUniqueNews": "1000"
}
```

服务会按时间窗口调用现有抓取链路，并在每个窗口后执行质量审计。补量只使用允许的领域政府、高校、科研、协会、企业等来源，按广西、国内优先；达到 `targetUniqueNews` 或可用来源耗尽后停止。

### 审核硬门槛

入库审核由 `NewsReviewService` 强制执行：

- 来源必须启用且绑定 `whitelistEntityId`。
- URL 必须是详情页，并通过 `UrlVerificationService` 的 HTTP 2xx/3xx 检查。
- 发布时间必须在 `2024-01-01` 到当前时间内。
- 主题相关性必须通过严格规则；配置里的 `requireKeywordMatch:false` 不再具有放行效果。
- 摘要必须来自正文，是 `body_text` 的子串，并天然包含至少一个硬词：`地球信息科学`、`遥感`、`测绘`、`GIS`、`北斗`、`空天信息`、`实景三维`、`时空智能`、`自然资源数字化`、`低空遥感`、`数字孪生`、`智慧城市`。清洗阶段不得追加 `关键词：<硬词>`；无正文证据或正文不强相关则拒绝入库。

### 新闻相关性分析

#### 分析关键词分布

```http
POST /api/v1/internal/crawl/analyze-relevance
X-Internal-Token: <your-token>
```

**响应示例：**

```json
{
  "totalNews": 694,
  "coreKeywordDistribution": {
    "地理信息": 120,
    "测绘": 95,
    "遥感": 80,
    "GIS": 65,
    "北斗": 50,
    "实景三维": 40,
    "时空智能": 30,
    "自然资源": 25,
    "低空遥感": 20,
    "数字孪生": 15,
    "智慧城市": 12,
    "空天信息": 8
  },
  "newsWithoutCoreKeywords": 200,
  "newsWithOneKeyword": 150,
  "newsWithTwoOrMoreKeywords": 410
}
```

#### 预览删除

```http
POST /api/v1/internal/crawl/preview-deletion?dryRun=true
X-Internal-Token: <your-token>
```

**查询参数：**

- `dryRun` (boolean, 可选): 是否为预览模式，默认 `true`

**响应示例：**

```json
{
  "totalNewsToDelete": 200,
  "totalVersionsToDelete": 250,
  "sampleNews": [
    {
      "newsId": 123,
      "newsCode": "news-123",
      "versionId": 456,
      "title": "学院年度总结会议",
      "summary": "会议通知内容",
      "publishedAt": "2024-01-15T10:00:00",
      "sourceName": "某大学官网",
      "matchedCoreKeywords": [],
      "matchedEntities": [],
      "willDelete": true
    }
  ],
  "auditReportPath": "/path/to/audit/report.csv"
}
```

#### 执行清理

```http
POST /api/v1/internal/crawl/cleanup-by-relevance?dryRun=false&batchSize=100
X-Internal-Token: <your-token>
```

**查询参数：**

- `dryRun` (boolean, 可选): 是否为预览模式，默认 `false`
- `batchSize` (int, 可选): 批处理大小，默认 `100`

**响应示例：**

```json
{
  "deletedNewsCount": 200,
  "deletedVersionsCount": 250,
  "auditReportPath": "/path/to/audit/report.csv",
  "dryRun": false,
  "message": "成功删除 200 条新闻（250 个版本）"
}
```

#### 全规则合规清理

最终更新使用全规则清理，而不是只按相关性清理。该接口会覆盖日期、来源白名单、来源域名、详情页、URL 状态、摘要来自正文、摘要硬词和正文强相关性。

```http
POST /api/v1/internal/crawl/cleanup-noncompliant
X-Internal-Token: <your-token>
Content-Type: application/json

{
  "dryRun": "true",
  "verifyUrls": "false"
}
```

`dryRun=true` 只生成 `target/audit/noncompliant-cleanup-{timestamp}.csv`，不修改数据；`dryRun=false` 会物理删除不合规新闻版本，并在存在合规历史版本时提升合规版本为当前版本。`verifyUrls=true` 会实时 GET 校验 URL，耗时较长，建议在最终验收审计中使用。

后端进程不可用时，可用同口径数据库脚本执行：

```powershell
node scripts\cleanup-noncompliant-strict.js --dryRun
node scripts\cleanup-noncompliant-strict.js
node scripts\audit-strict-news.js
```

### 严格相关性规则

新闻必须满足以下条件之一才被认为是相关的：

1. **至少2个核心关键词**：标题、摘要或关键词中包含至少2个核心关键词
2. **1个核心关键词 + 1个实体名称**：包含至少1个核心关键词和1个实体白名单中的名称

#### 核心关键词列表

中文关键词：
- 地球信息科学
- 地理信息
- 测绘
- 遥感
- 北斗
- 空天信息
- 实景三维
- 时空智能
- 自然资源数字化
- 低空遥感
- 数字孪生
- 智慧城市

英文关键词（使用词边界匹配）：
- GIS
- GPS
- RS (Remote Sensing)
- LiDAR
- SAR
- UAV
- BDS (BeiDou)
- GNSS
- DEM
- DSM

#### 词边界匹配

- **英文关键词**：使用正则表达式 `\b(keyword)\b` 进行词边界匹配，避免误匹配（如 "GIS" 不会匹配 "register"）
- **中文关键词**：直接使用 `contains` 匹配

### 审计日志

所有删除操作都会记录到 `cleanup_audit_log` 表中，包括：

- 操作类型（`delete_news`, `delete_version`）
- 新闻ID和版本ID
- 删除原因
- 删除时间
- 操作者

同时会生成 CSV 格式的审计报告，保存在 `target/audit/deletion-audit-{timestamp}.csv`。
