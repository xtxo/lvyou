-- Target: LVYOU creator-intake D1; requires 001-curated-works.sql.
-- Adds one editorial link, not a creator submission.
INSERT INTO curated_works (
  id, original_title, display_title, url, creator, creator_url, country, region, city, attraction, category, cover_path, search_aliases, display_order
) VALUES (
  'guilin-online', 'Guilin Online · 网上桂林', '网上桂林', 'https://glol.rcpd.cc/', 'idoknow 团队', 'https://github.com/idoknow',
  '中国', '广西', '桂林', '桂林旧城与漓江', 'city-game', '/assets/guilin-online-cover.webp', '象鼻山 象山 王城正阳门 正阳门 解放桥 漓江', 50
)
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
