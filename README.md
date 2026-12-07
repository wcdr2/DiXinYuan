# 广西地球信息产业发展研究

围绕广西十四个设区市，浏览地球信息产业的新闻、主题变化、产业链和知识图谱。前端使用 Next.js 15、React 19 和 TypeScript，采集与查询服务使用 Java 21、Spring Boot 3 和 MySQL 8。

## 下载后运行

准备 **Node.js 22 LTS 和 npm**。在 GitHub 选择 **Code → Download ZIP** 后解压，在含有 `package.json` 的目录打开终端。使用 Git 的读者也可以执行：

```sh
git clone https://github.com/wcdr2/DiXinYuan.git
cd DiXinYuan
```

在项目根目录执行：

```sh
npm ci
npm run dev
```

打开 [中文首页](http://localhost:3000/zh) 或 [英文首页](http://localhost:3000/en)。首次运行只需要上述两条 npm 命令。页面素材、字体和八个公开展示数据文件均随仓库提供。此模式无需配置数据库、复制环境文件或等待新闻采集。Windows PowerShell 如果拦截 `npm.ps1`，用 `npm.cmd` 执行相同命令。

**核对版本数据。** 2026 年 12 月 7 日发布快照有 **1,057 篇公开新闻**，其中 **204 篇广西相关**。来源目录有 **220 个启用来源**，其中 **63 家**在此版本有公开新闻。知识图谱有 **1,163 个实体、1,162 条关系**。在[项目介绍](http://localhost:3000/zh/about)查看覆盖统计，在[站内问答](http://localhost:3000/zh/assistant)输入“当前网站有多少篇新闻？”可以核对新闻总数。快照模式的回答会标注归档。后续发布请以对应提交的[快照汇总](datasets/generated/summary.json)为准。

快照固定发布时的公开记录。首页近期栏目、词云及地图的时间筛选仍按访问当天计算，过了窗口的报道可以在新闻资料库或地图的“全部”中查看。需要继续增加新闻，请按下节启动后端。

## 使用 MySQL 运行并继续采集

额外准备 **MySQL 8、JDK 21 和 Maven 3.8+**。前后端使用两个终端。以下步骤可从刚下载的项目开始。

1. 在 MySQL 中创建专用空库，准备一个对该库有建表、索引和读写权限的账号。Spring Boot 启动时自动执行 Flyway 迁移。

   ```sql
   CREATE DATABASE gx_geo_news CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

2. 在项目根目录复制 `.env.example` 为 `.env.local`。PowerShell 用 `Copy-Item .env.example .env.local`，macOS/Linux 用 `cp .env.example .env.local`。填写数据库地址、用户名、密码和自选的内部采集令牌。以下是首次还原展示数据所需的配置：

   ```dotenv
   JAVA_API_BASE_URL=http://localhost:8080
   SPRING_DATASOURCE_URL=jdbc:mysql://localhost:3306/gx_geo_news?useUnicode=true&characterEncoding=utf8&connectionCollation=utf8mb4_unicode_ci&serverTimezone=Asia/Shanghai&allowPublicKeyRetrieval=true&useSSL=false
   SPRING_DATASOURCE_USERNAME=你的数据库账号
   SPRING_DATASOURCE_PASSWORD=你的数据库密码
   CRAWL_TRIGGER_TOKEN=自行设置的随机令牌
   APP_IMPORT_ON_STARTUP=true
   APP_AUTO_CRAWL_ON_STARTUP=false
   ```

3. **终端一**从根目录进入 `backend`，构建并运行。保持终端打开。

   ```sh
   cd backend
   mvn -DskipTests package
   java -jar target/gx-geo-news-backend-0.1.0.jar
   ```

   开发时也可从同一目录执行 `mvn spring-boot:run`。若 Windows 中含中文的下载路径触发 Maven 插件的 `ClassNotFoundException`，使用上面的 JAR 命令。后端读取根目录的 `.env.local` 和 `../datasets`。首次启动且来源表为空时，导入随版本发布的新闻、快照和最近一轮来源日志。已有来源的数据库保留现有数据。

4. 打开[后端健康检查](http://localhost:8080/api/v1/health)，再查看[新闻总数](http://localhost:8080/api/v1/news/page?page=1&pageSize=1)。等首次导入完成，`totalElements` 应等于上面的发布快照数。**终端二**在项目根目录执行 `npm ci`、`npm run dev`。如果前端已经启动，修改环境文件后重启一次。在项目介绍中确认数据来源已切换到在线服务。

5. 要开始采集，将 `.env.local` 中 `APP_IMPORT_ON_STARTUP` 改为 `false`、`APP_AUTO_CRAWL_ON_STARTUP` 改为 `true`，重启后端。每次以该配置启动后端，会异步发起一轮抓取。公开快照不含历史增量游标，首次抓取的起点由 `APP_CRAWL_FIRST_START` 控制。希望从本版发布日继续可设为 `2026-12-07T00:00:00`。以后按本库上一次成功或部分成功的采集窗口结束时间，默认回退十分钟续抓。可在[来源说明](http://localhost:3000/zh/sources)查看各来源结果，或查看[采集状态接口](http://localhost:8080/api/v1/collection-status)。

数据库接入后的统计反映这台机器实际抓取和审核通过的内容。GitHub 分发公开展示数据；原始采集正文、候选队列、全部历史版本和私有凭据留在各部署环境。需要迁移既有采集历史时，按[数据库备份与恢复说明](docs/DATABASE.md)迁移自己的数据库。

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

在根目录执行。生产构建读取当前检出的数据，普通安装、启动和构建均不会重新抓取或改写新闻。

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
