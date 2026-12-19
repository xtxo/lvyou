-- Target: LVYOU creator-intake D1. Curated links are not creator submissions.
-- Additive migration: never create an intake receipt or mark a creator's rights box.
CREATE TABLE IF NOT EXISTS curated_works (
  id TEXT PRIMARY KEY NOT NULL,
  original_title TEXT NOT NULL,
  display_title TEXT NOT NULL,
  url TEXT NOT NULL UNIQUE CHECK (url LIKE 'https://%'),
  creator TEXT NOT NULL,
  creator_url TEXT NOT NULL CHECK (creator_url LIKE 'https://%'),
  country TEXT NOT NULL,
  region TEXT NOT NULL,
  city TEXT NOT NULL,
  attraction TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('city-game','landmark','virtual-tour','other')),
  cover_path TEXT CHECK (cover_path IS NULL OR cover_path LIKE '/assets/%'),
  search_aliases TEXT NOT NULL DEFAULT '',
  display_order INTEGER NOT NULL CHECK (display_order > 0)
);

CREATE INDEX IF NOT EXISTS curated_works_city ON curated_works(city, attraction, display_order);
CREATE INDEX IF NOT EXISTS curated_works_category ON curated_works(category, display_order);

INSERT INTO curated_works (
  id, original_title, display_title, url, creator, creator_url, country, region, city, attraction, category, cover_path, search_aliases, display_order
) VALUES
  ('youyuan-night', '游园·姑苏夜游', '游园·姑苏夜游', 'https://justaboringname.github.io/youyuan/', 'Yihan Zhu', 'https://github.com/Justaboringname', '中国', '江苏', '苏州', '苏式园林', 'landmark', '/assets/youyuan-night-cover.webp', '姑苏 月洞门 游园 夜游', 10),
  ('shuiyue-garden', '水月间·姑苏园林', '苏州 · 水月间', 'https://skynet2000.github.io/shuiyue-garden/', '冻梨 dlidex', 'https://x.com/skynet_tiantian', '中国', '江苏', '苏州', '苏式园林', 'landmark', '/assets/shuiyue-garden-cover.webp', '姑苏 水月间 镜池 月洞门 拱桥 喂鱼 煮茶', 20),
  ('wuhan-roam', 'Slop 武汉', 'Slop 武汉', 'https://lightyearzh.github.io/slop-wuhan/', 'LightYearZh', 'https://github.com/LightYearZh', '中国', '湖北', '武汉', '武汉核心城区', 'city-game', '/assets/wuhan-roam-cover.webp', '武汉漫游 江汉路 江汉关 黄鹤楼 长江大桥', 30),
  ('mont-saint-michel', 'Mont-Saint-Michel', '法国圣米歇尔山', 'https://mont-saint-michel.openai.chatgpt.site/', 'Romain Huet', 'https://x.com/romainhuet', '法国', '诺曼底', '勒蒙圣米歇尔', '圣米歇尔山', 'virtual-tour', NULL, '圣米歇尔山修道院 圣米歇尔山湾 Mont Saint Michel 潮汐 国王门 Grande Rue', 40)
ON CONFLICT (id) DO UPDATE SET
  original_title = excluded.original_title,
  display_title = excluded.display_title,
  url = excluded.url,
  creator = excluded.creator,
  creator_url = excluded.creator_url,
  country = excluded.country,
  region = excluded.region,
  city = excluded.city,
  attraction = excluded.attraction,
  category = excluded.category,
  cover_path = excluded.cover_path,
  search_aliases = excluded.search_aliases,
  display_order = excluded.display_order;
