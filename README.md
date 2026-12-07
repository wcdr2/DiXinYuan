# 广西地球信息产业发展研究

围绕广西十四个设区市，浏览地球信息产业的新闻、主题变化、产业链和知识图谱。前端使用 Next.js 15、React 19 和 TypeScript，采集与查询服务使用 Java 21、Spring Boot 3 和 MySQL 8。

## 本地运行：先启动后端抓取，再启动前端浏览

需要 **MySQL 8、JDK 21、Maven 3.8+、Node.js 22 LTS 和 npm**。启动后，Java 后端负责抓取和写入 MySQL，Next.js 前端通过后端 API 读取新闻。以下命令在 PowerShell、macOS 或 Linux 终端均可执行，复制配置文件的命令按系统选择。

### 1. 下载项目，配置一次数据库

在 GitHub 选择 **Code → Download ZIP** 并解压，打开包含 `package.json`、`.env.example` 和 `backend` 的项目根目录。也可以通过 Git 下载：

```sh
git clone https://github.com/wcdr2/DiXinYuan.git
cd DiXinYuan
```

启动本机 MySQL 服务，在 MySQL 客户端中用有建库权限的账号执行：

```sql
CREATE DATABASE gx_geo_news CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

在项目根目录复制配置文件。Windows PowerShell 执行 `Copy-Item .env.example .env.local`，macOS/Linux 执行 `cp .env.example .env.local`。编辑 `.env.local`：

| 配置项 | 如何填写 |
| --- | --- |
| `SPRING_DATASOURCE_USERNAME`、`SPRING_DATASOURCE_PASSWORD` | 填写自己 MySQL 的账号和密码。该账号需要能在新库中建表、建索引和读写数据 |
| `SPRING_DATASOURCE_URL` | 示例连接本机 3306 端口的 `gx_geo_news`。使用其他端口或库名时修改这里 |
| `CRAWL_TRIGGER_TOKEN` | 设置自己的随机令牌，供手动采集等内部接口使用 |
| `JAVA_API_BASE_URL` | 默认 `http://localhost:8080`，用于前端访问 Java 后端 |
| `DEEPSEEK_API_KEY` | 使用站内 AI 生成式问答时，在项目根目录的 `.env.local` 中填写自己的 DeepSeek API 密钥。留空也可抓取新闻、浏览网站和查询新闻总数。若前端已启动，保存后重启 Next.js 服务即可生效 |
| `APP_IMPORT_ON_STARTUP=true` | 来源表为空时导入随仓库发布的数据。以后使用同一个库，自动跳过初始化 |
| `APP_AUTO_CRAWL_ON_STARTUP=true` | 每次启动后端自动发起一轮后台抓取 |
| `APP_CRAWL_FIRST_START` | 本版设为 `2026-12-07T00:00:00`，从发布快照当日开始补抓。需要回溯更早的历史时，可在首次启动前调整 |

### 2. 终端一：启动 Java 后端

从项目根目录执行，并保持终端运行：

```sh
cd backend
mvn spring-boot:run
```

首次启动会依次建表、导入发布数据，然后启动采集。随本版导入的基线有 **1,057 篇公开新闻、220 个启用来源**。后端开始接收 HTTP 请求时，首次导入可能还在进行。打开[后端健康检查](http://localhost:8080/api/v1/health)，再打开[采集状态](http://localhost:8080/api/v1/collection-status)。本轮出现 `running` 表示抓取已开始，随后可以一边浏览网站，一边抓取。

如果 Windows 的中文目录导致 Maven 启动时报 `ClassNotFoundException`，可在同一 `backend` 目录执行 `mvn -DskipTests package`，然后执行 `java -jar target/gx-geo-news-backend-0.1.0.jar`，两种启动方式读取同一份配置。

### 3. 终端二：启动前端，打开网站

**新开一个终端，回到项目根目录**，执行：

```sh
npm ci
npm run dev
```

首次安装或依赖锁文件更新时运行 `npm ci`；平时启动前端直接运行 `npm run dev`。Windows PowerShell 若拦截 `npm.ps1`，可以用 `npm.cmd ci` 和 `npm.cmd run dev`。

打开[中文首页](http://localhost:3000/zh)或[英文首页](http://localhost:3000/en)。两个终端都保持运行。

### 4. 确认抓取结果和页面使用的数据

- 在[来源说明](http://localhost:3000/zh/sources)打开“查看更新日志”，查看本轮已处理的来源、候选、重复和入库版本数。已有报道更新也会产生新版本，新闻总篇数只在出现新的公开报道时增加。
- 打开[项目介绍的统计接口](http://localhost:3000/api/project-overview)，`coverage.status` 为 `live` 表示前端已连到后端。`coverage.data.articles` 应与[后端新闻分页](http://localhost:8080/api/v1/news/page?page=1&pageSize=1)中的 `totalElements` 对应。若显示 `archive`，检查后端是否运行、前端的 `JAVA_API_BASE_URL` 是否正确，修改配置后重启前端。
- 在[新闻资料库](http://localhost:3000/zh/news)刷新页面查看已入库的报道。本库下次启动后，采集会从最近一次成功或部分成功的抓取窗口结束时间向前回退十分钟继续；保持后端运行期间，启动开关只触发这一轮。

公开展示数据随 GitHub 分发。需要一并迁移历史采集窗口、原始正文和审计记录时，见[数据库备份与恢复](docs/DATABASE.md)。

## 页面入口

| 板块 | 可以做什么 |
| --- | --- |
| [首页](http://localhost:3000/zh) | 从桂林山水首屏进入产业焦点、近期栏目和专题分析 |
| [新闻资料库](http://localhost:3000/zh/news) | 按日期、语言、来源、地区、分类和关键词筛选，分页浏览并返回原筛选结果 |
| [词云](http://localhost:3000/zh/word-cloud) | 切换综合、政策、技术、企业四个主题，比较 7、30 或 90 天窗口，从主题编年志追溯原报道 |
| [产业链](http://localhost:3000/zh/industry-chain) | 查看各环节的新闻热度、趋势、城市分布和支撑判断的新闻 |
| [广西产业地图](http://localhost:3000/zh/map) | 选择十四市、主题和时段，查看城市档案、两城对读，进入同口径新闻列表 |
| [知识图谱](http://localhost:3000/zh/knowledge-graph) | 在省域与城市间切换，以图形或文字浏览五类要素、实际关系与证据 |
| [来源说明](http://localhost:3000/zh/sources) | 检索来源和白名单机构、查看机构档案、报道与各来源的采集日志 |
| [项目介绍](http://localhost:3000/zh/about) | 查看研究内容、数据覆盖和图谱规模 |
| [站内 AI 问答](http://localhost:3000/zh/assistant) | 查询站内事实，按证据链接复核回答。生成式回答需要配置自己的 `DEEPSEEK_API_KEY` |
| [多模态数据](http://localhost:3000/zh/topic-one) | 使用独立的 MapLibre 二维底图与三维地形，底图服务需要网络连接 |

导航中的“AI 知识库”指向独立服务，访问取决于该服务的网络权限。广西产业地图随项目提供地形素材。站内问答支持直接回答新闻数、来源数和图谱规模，这些问题在快照模式也可使用。

## 构建、检查与发布

在根目录执行。生产构建读取当前检出的数据，前端安装和构建使用仓库快照；启动 Java 后端时，后端根据采集配置更新 MySQL。

| 命令 | 用途 |
| --- | --- |
| `npm ci` | 按已提交的 `package-lock.json` 安装依赖 |
| `npm test` | 检查新闻、词云、产业链、项目介绍与站内问答的规则 |
| `npm run validate` | 执行规则测试、类型检查、数据审计和生产构建 |
| `npm run build`，再 `npm start` | 审计当前数据、构建并在 3000 端口提供生产站点 |
| `npm run data:snapshot -- http://localhost:8080` | 维护者在一轮采集完成后，从正式公开接口导出完整分页、图谱与日志，并重建发布快照；检查差异后随代码提交 |
| `npm run data:refresh` | 重新生成工作区数据；按配置使用数据库、采集或种子输入，会改写 `datasets/generated` |

部署前端时发布整个项目并执行生产构建；部署后端时保留仓库的 `datasets/config` 和 `datasets/generated`，或通过 `APP_IMPORT_ROOT` 指向它们的父目录。第三方密钥只放在服务端运行环境。后端集成测试需要独立的 MySQL 测试库，从 `backend` 运行 `mvn test`。

## 维护文档

- [系统架构与各页面的数据来源](docs/ARCHITECTURE.md)
- [公共查询、站内分析和采集 API](docs/API.md)
- [数据库表、审核口径与备份](docs/DATABASE.md)
- [采集质量清理指南](docs/CLEANUP_GUIDE.md)
- [课题一二维与三维地图](docs/TOPIC_ONE_MAP.md)
