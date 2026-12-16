# LVYOU.APP 旅行护照 · 维护说明

此目录是独立的 Cloudflare Worker 源码及本地测试，不放入 Pages 静态输出。创作者请读 [旅站接入规范](./SCENE-STAMPS.md)。

## 部署与验收

1. 使用专用 D1 数据库（推荐名 `lvyou-visits`），在其中按顺序执行 `schema.sql`。共四条语句，可整份执行或逐条执行。只新增 `lv_visit_*` 表并首次生成限流盐，重复执行不重置已有内容。不要把本地测试数据导入线上。
2. Worker 用 ES Module 格式，只上传 `worker.mjs`，D1 绑定名 `DB`，无需外部请求、npm 运行依赖或客户端密钥。按平台支持设置兼容日期；本地 workerd 的兼容日期为 2026-07-01。必要时另行核对升级差异。平台采样只保留脱敏运行状态；不要记录调用头、原始地址、请求体、SQL 绑定值或返回体。应用自身仅输出固定错误事件。
3. 先用隔离的本地 D1 完成下列测试。线上只绑定精确路径 `lvyou.app/api/visits` 与 `www.lvyou.app/api/visits`，不用通配符，不添加 workers.dev 写入入口，不覆盖投稿/许愿路由。公网验收**仅 GET**：确认两域都是 JSON、版本为 1、十个键都在且为非负整数、无缓存。正常旅客到达才签发第一张票，不在生产环境运行测试 POST 或浏览器自动盖章。
4. 再发布使用该接口的站内页面。开通前的真实浏览、未启用编号的本机足迹不补录。若数据库、路由或运行时异常，先让前端仅保留本机足迹，再修复或恢复兼容旧版 Worker；不要改写或清空已发号的表。**不要删除/重排票据、重用站点 ID 或更改凭据散列的版本前缀。**
5. 为新站注册稳定 ID 时，同步更新 Worker 的 `SCENES`、本目录测试里的预期站点、前端护照显示名/入口/就绪钩子、场景表以及贡献者规范。先部署兼容新 ID 的 API，再接入入口。数据库不用加列。未审核的投稿和外站脚本不能直接领号。

## 接口 v1

只接受精确的 HTTPS 路径 `/api/visits`，不接受查询参数。所有返回都是不可缓存的 JSON，无 cookie，也不设置跨站许可。只读汇总可直接访问；若带 Origin 必须与请求 URL 的来源一致。POST 要求同源 Origin，仅 `https://lvyou.app` 与 `https://www.lvyou.app`；有 Fetch Metadata 时要求 same-origin。两个来源共用同一数据库，但浏览器本机存储互不共享。

- **GET** → 200，`{version:1,totals:{base:0,nanning:0,yuanmingyuan:0,tianmen:0,song:0,spring:0,garden:0,future:0,xiangshan:0,eiffel:0,xian:0}}`。这里的零仅表示空库契约，不是线上读数。
- **POST** → 200，首发、重复提交、超时后重试均为 `{version:1,scene:'spring',ordinal:1,total:1}`。ordinal 为这张票首次获发的号，total 是查询时该站已签发总数，后者会增长。只在请求体提交 `{scene,visitId}` 两个字段，内容类型 application/json（UTF-8），上限 256 字节。visitId 为本站容器按来源、按场景独立生成并持久化的 `crypto.randomUUID()`（v4）。它是私密重试凭据，不应置入链接、分享内容、日志或第三方服务。客户端不跟踪或无法可靠保存凭据时禁止申请。
- **错误** → `{error:'code'}`。400 invalid_json / invalid_fields / invalid_scene / invalid_visit_id；403 forbidden / opted_out；404 not_found；405 method_not_allowed；413 too_large；415 json_required；429 rate_limited；503 unavailable。429/503 附 `Retry-After` 秒数。重试只用同一凭据，避免刷新领新号；其他错误不应自动重试。GPC 或 DNT 为 1 时只读不写。本机关闭编号由宿主阻止上报。
- 没有公开的按人查询、写总数、重置、删号、管理或第三方收集接口。Origin 限制和限流是防误用措施，不证明真人、实际时长或外站访问；不得把数字当作精确 UV、付费结算或投票依据。

## 客户端联调要点

- 首次创建凭据、写回号码、更新探索章、切换匿名编号和清除本机记录应使用同一把 Web Lock。不可持锁等待网络。锁不可用或获锁失败时不新建凭据；已有合法凭据可继续幂等重试。
- 只在真实内容就绪后登记。先加载护照再加载基地向导；时代场景还要验证真实加载的场景 ID 与目标一致。空状态、资源未就绪、地图预览不签号。
- 处理响应时再次核对本机凭据。用户确认清除后，即使前一请求迟到，也不能复活旧号或覆盖另一个标签刚签的新号。只删除当前来源的本机护照记录和私有凭据，保留参与编号的开关，服务端累计量不变。
- 联调始终用隔离浏览器与临时 D1，将静态资源、GET 和 POST 全部转到本地，不对真实域名发请求。测试同站并发、不同站并发、丢回包重试、DNT/GPC、拒绝存储、禁用锁、已保存凭据、清除后延迟响应、降级视图和加载先后顺序。

## 一致性与隐私

每站按 `SHA-256("lv:v1:" + scene + ":" + lowercase(visitId))` 索引，账本只存 scene、ordinal 和 receipt_hash。重复请求先读原号；新票使用 D1 [batch 事务](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch) 依次执行：只为新票预占限额、按该站最大号加一插入、查回票据和当前总数、有限清理过期限流桶。相同收据竞争由唯一约束和事务内重查去重。任何一步失败全部回滚。只有成功追加才占号；从不以 AUTOINCREMENT 的跳号推算到访量。只读汇总使用按站复合主键的索引末端查找，避免全表计数。

新票限流按边缘传入的连接地址、场景、整点小时做带私有随机盐的 HMAC，每桶最多 60 张新票。只存小时、独立摘要和用量；不与票据关联，不按 IP 去重。每个签发事务最多清理 32 个早于上一个整点小时的旧桶，低流量下物理清理可能顺延。已有票重试不耗额；同一公共网络可能暂时受限。无可信边缘地址/数据库不可用时不发号。账本不含用户姓名、坐标、设备指纹、原始 IP、访问时间或任何关联多站的用户标识。

## 本地回归

Node.js 24，开发依赖 `miniflare@4.20260701.0`。在本目录使用已安装的依赖（或通过 `NODE_PATH` 指向开发依赖目录）：

```sh
node --check worker.mjs
node test.mjs
node test-sqlite.mjs
```

- `test.mjs`：Miniflare/workerd 仅在回环地址启动，D1 数据临时保存，`dispatchFetch` 不访问生产。覆盖方法/来源、隐私偏好、输入边界、并发重试与不同凭据、跨站隔离、配额、索引计划、迁移、失败回滚。故意注入的数据库失败会输出一次 `visit_service_unavailable`，预期最终为 PASS。
- `test-sqlite.mjs`：Node 内置 SQLite 内存库，用同一 Worker 的 SQL 测十万行本地样本、限流整点切换、换网络、过期清理和完整性，不代表线上吞吐量。测试时可能看到 Node 的 SQLite API 实验性提示。

本地通过不等于生产已部署。保持 Worker、D1 迁移、静态站发布、公网 GET 验证的状态分开记录。
