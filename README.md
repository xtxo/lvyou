# LVYOU.APP · 网上旅游

**去任何地方，去任何时候。**

网上旅游不只是在地图上换个坐标。你可以沿真实的城市散步，也可以穿进一本书、回到记忆里的一年，或去还没发生的未来。我们想和大家一起造一个可以走进去逛的世界。

[开始漫游](https://lvyou.app/) · [提交你的作品](https://lvyou.app/submit/) · [给 Agent 的说明](AGENTS.md) · [场景接入规范](docs/scene-stamps.md)

**想让 Agent 帮你投稿？** 把下面这句话和作品链接发给它：

> 请先读 https://raw.githubusercontent.com/xtxo/lvyou/main/AGENTS.md ，根据我的作品选择投稿方式，整理一版可直接提交的草稿。缺什么就问我，等我确认再提交。

## 这只是几块砖

- 到 **大观园** 过沁芳桥，在潇湘馆拆一封诗笺。
- 回到 **2000 年除夕**，在雪院里放一串虚拟鞭炮，进屋包饺子、看春晚。
- 去 **2186 年的云海天港** 等鲸舟，向云海寄一张信笺。

这些是示例，不是对内容的限制。真实或虚构、现代或古代、3D 或别的形式都欢迎。最重要的是，它让人有点想进去看看。

## 一起共建

1. **投稿已有作品。** 有可打开的网页版作品就可以[投稿](https://lvyou.app/submit/)。填写作品类型、名称、地点、体验链接、介绍和创作者署名，确认展示授权。封面选填。
2. **分享一个构想。** 还没做完也可以用 [GitHub Issues](https://github.com/xtxo/lvyou/issues/new/choose) 提一个想做的目的地，说明时代、地点和访客进去后能做什么。
3. **贡献代码。** 新站先用 Issue 和维护者确认范围及永久 ID，再按[场景接入规范](docs/scene-stamps.md)提交 Pull Request。请附桌面和手机截图、复现方式和素材授权来源；不要上传密钥、个人数据或自己无权分享的素材。

投稿和代码都由维护者人工审核，不会因提交或合并而自动上线。作品链接不会被当作代码运行在官网。详见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 本地运行

    python3 -m http.server 8080 --directory site

用浏览器打开 http://localhost:8080/。核心 3D 场景无需安装依赖。投稿服务运行在官网，本地静态预览不会向生产环境写入数据。

- site/index.html：地球、随机一站与入口。
- site/world/、site/song/：旅行基地和《清明上河图》主题漫游。
- site/era/：时空场景与共用漫游界面。
- site/submit/：投稿界面；通过审核的作品会出现在新版首页的「共建作品」。

第三方许可和署名见 [THIRD_PARTY.md](THIRD_PARTY.md) 以及网站图像来源。
