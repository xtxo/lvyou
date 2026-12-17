# LVYOU.APP · 网上旅游

## 把你的家乡，做成一站网上旅行

朋友第一次来你的家乡，你会先带他去哪儿？是清早冒着热气的早点铺，还是小时候放学总要绕过去看一眼的那条河？

**把你最想带人去的地方做成一站，和我们一起把家乡放上 LVYOU.APP。** 让从没来过的人沿着你熟悉的路走一趟，也让离家的人想家时回来看看。不用一口气做完整座城，从一条街、一家店，或一段街坊常讲的故事开始就好。

[**提交我的家乡作品**](https://lvyou.app/submit/) · [**我有一站想做**](https://github.com/xtxo/lvyou/issues/new?template=destination.yml) · [先去逛逛](https://lvyou.app/)

## 一起共建

1. **已有能体验的网页：** [在官网投稿](https://lvyou.app/submit/)。附上作品链接、简介和创作者署名，确认有权分享。封面选填。审核通过后，访客就能从 LVYOU.APP 打开你的作品。
2. **只有一个地点或点子：** [在 GitHub 提个构想](https://github.com/xtxo/lvyou/issues/new?template=destination.yml)。告诉大家是哪里、哪个年代，来的人能做的一件事。不用先把它做出来。
3. **想造一座站内 3D 场景：** 先在 Issue 里和维护者确认范围及永久 ID，再按[场景接入规范](docs/scene-stamps.md)提 Pull Request。记得附上桌面和手机截图、体验步骤和素材授权来源。

外链作品与站内场景都要人工审核，提交不等于上线。官网只链接到外站作品，不在站内运行投稿者的代码。请勿在公开 Issue 或 PR 里上传密钥、私人信息或未获授权的素材。详见[共建细则](CONTRIBUTING.md)。

### 想请 Agent 帮忙？

把下面这句话和作品链接发给它，或直接打开[给 Agent 的说明](AGENTS.md)。

> 请先读 https://raw.githubusercontent.com/xtxo/lvyou/main/AGENTS.md ，根据我的作品选择投稿方式，整理一版可直接提交的草稿。缺什么就问我，等我确认再提交。

## 旅程也可以穿越时间

- 到 **大观园** 过沁芳桥，在潇湘馆拆一封诗笺。
- 回到 **2000 年除夕**，在雪院里放一串虚拟鞭炮，进屋包饺子、看春晚。
- 去 **2186 年的云海天港** 等鲸舟，向云海寄一张信笺。

真实和虚构的地方都欢迎。你也可以把家乡做成小时候的模样，带大家走一遍今天已经找不到的路。

## 本地运行

    python3 -m http.server 8080 --directory site

用浏览器打开 http://localhost:8080/。核心 3D 场景无需安装依赖。投稿服务运行在官网，本地静态预览不会向生产环境写入数据。

- site/index.html：地球、随机一站与入口。
- site/world/、site/song/：旅行基地和《清明上河图》主题漫游。
- site/era/：时空场景与共用漫游界面。
- site/submit/：投稿界面；通过审核的作品会出现在新版首页的「共建作品」。

第三方许可和署名见 [THIRD_PARTY.md](THIRD_PARTY.md) 以及网站图像来源。
