# 数据库与快照

Spring Boot 使用 Flyway 管理 MySQL 8 数据库。新库按 [README 的完整模式](../README.md)启动。所有字段类型、索引和约束以[迁移目录](../backend/src/main/resources/db/migration)为准。

## 数据表与统计

| 表 | 内容 |
| --- | --- |
| `sources` | 来源代码、名称、类型、入口、抓取规则、启用状态和绑定的白名单实体 |
| `news` | 新闻身份、来源、规范 URL、slug、首次/末次发现时间及当前版本指针 |
| `news_versions` | 各版本的标题、摘要、正文证据、链接状态、发布日期、分类、地区和关键词 |
| `crawl_runs`、`crawl_run_sources` | 采集轮次、时间窗口、逐来源状态、候选与增量结果 |
| `news_candidates` | 抓取候选、审核结果、拒绝原因和原始载荷 |
| `dataset_snapshots` | 按类型和轮次保存的派生 JSON，通过 active 选择可用版本 |
| `cleanup_audit_log` | 清理条件、预览标志、删除数量及审计报告位置 |

页面上的新闻总数按当前版本计算。资格条件包括启用且已绑定白名单的来源、可访问 URL 标志、允许日期范围与摘要硬词。相同过滤条件的计数与新闻列表共用 `NewsMapper.VISIBLE_ARTICLES`。严格质量审计还会核对正文、摘要包含关系和主题相关性，可按需重新校验 URL。接口见 [API 说明](API.md)。

## 初次导入与增量抓取

Flyway 依次创建基础表、增量采集表和字段、清理审计表、来源白名单与 URL 校验字段，以及正文证据字段。以 `APP_IMPORT_ON_STARTUP=true` 启动且来源表为空时，导入器在事务中同步配置、公开新闻、派生数据和发布快照中的最近一轮来源日志。

发布快照保存页面使用的公开记录及可追溯的文章链接。采用仓库示例配置时，首次导入在本库记作 `seed-import`，事务提交后，同一次后端启动会异步发起 `startup-auto` 抓取。新库按 `APP_CRAWL_FIRST_START` 确定起点，之后按本库已成功或部分成功的抓取窗口续抓。各原始候选、完整正文与过去的采集窗口需通过数据库备份迁移。

## 备份与恢复

完整迁移需同时保存数据库、对应版本的仓库及私有运行配置。下面假设库名为 `gx_geo_news`，账号为 `gx_user`；密码由客户端交互输入。

```sh
mysqldump --single-transaction --no-tablespaces --default-character-set=utf8mb4 -u gx_user -p --result-file=gx_geo_news.sql gx_geo_news
```

在目标 MySQL 创建一个新的空库，使用 MySQL 客户端登录，在提示符内输入：

```sql
USE gx_geo_news;
SOURCE gx_geo_news.sql;
```

`SOURCE` 的文件路径相对客户端启动目录。还原后先关闭自动抓取，核对 `/api/v1/news/page?pageSize=1`、`/api/v1/project-overview/coverage` 与 `/api/v1/collection-status`，再恢复采集配置。原始 SQL 转储和私有环境文件由运维方分别保存。
