# 外链选介资料（非作者投稿）

Cloudflare D1 `lvyou-creator-intake` 中，`works` 是创作者投稿队列，不用它登记编辑收录，也不伪造投稿回执、投稿人确认或封面许可。迁移 `migrations/001-curated-works.sql` 为编辑收录新增独立的 `curated_works` 表，分别保存原名、展示名、国家、地区、城市、景点、类型和搜索别名，另存作品、作者链接以及本站封面资源路径（无单独文件时留空）。首次收录四条，重复运行按稳定作品 ID 更新，不重复插入。

- 在 Dot 云电脑用 `python3 services/lvyou-work-intake/check-curated-works.py` 演练。真实 SQLite 文件落盘后重新打开，测试城市、景点、别名查询及重复迁移。
- 正式数据库仅在该版本获准发布后运行上述 SQL；只读复验四个作品 ID、行数、城市和原名。该迁移不要求上线 Worker，也不改投稿 API。
- 现版首页仍用 HTML 数据即时筛选，不新增网络请求。未来把检索扩展到 API 时，应从 `curated_works` 取公开元数据，使用参数化查询，不读取或返回私有投稿记录。新增或更名选介时同步页面和 SQL，直至接入统一数据层。

`migrations/002-curated-guilin.sql` 只追加《网上桂林》，不重放或更改首批记录。在隔离的 Dot 云电脑执行 `python3 services/lvyou-work-intake/check-curated-guilin.py` 可核对新增一条、索引字段、封面、既有资料及投稿不变；生产仅在此版获准后执行 002。
