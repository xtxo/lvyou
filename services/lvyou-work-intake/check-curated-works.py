"""Exercise the D1-compatible SQL in an isolated, on-disk SQLite database."""
from contextlib import closing
from pathlib import Path
import sqlite3
import tempfile

root = Path(__file__).resolve().parent
migration = (root / "migrations" / "001-curated-works.sql").read_text()
expected = ["youyuan-night", "shuiyue-garden", "wuhan-roam", "mont-saint-michel"]
lookup = """
SELECT id FROM curated_works
WHERE instr(lower(country || ' ' || region || ' ' || city || ' ' || attraction || ' ' ||
                  original_title || ' ' || display_title || ' ' || search_aliases), lower(?))
ORDER BY display_order;
"""
with tempfile.TemporaryDirectory() as tmp:
    path = Path(tmp) / "curation.sqlite"
    with closing(sqlite3.connect(path)) as db:
        # Sentinel for the pre-existing intake table: the migration must not mutate it.
        db.executescript("CREATE TABLE works(id TEXT PRIMARY KEY); INSERT INTO works VALUES ('intake-sentinel');")
        db.executescript(migration)
        db.executescript(migration)
        db.commit()
    with closing(sqlite3.connect(path)) as db:
        assert [x[0] for x in db.execute("SELECT id FROM curated_works ORDER BY display_order")] == expected
        stored_cover = db.execute("SELECT cover_path FROM curated_works WHERE id='shuiyue-garden'").fetchone()
        assert stored_cover == ("/assets/shuiyue-garden-cover.webp",)
        assert (root.parent.parent / ("site" + stored_cover[0])).is_file()
        assert db.execute("SELECT id FROM works").fetchall() == [("intake-sentinel",)]
        assert db.execute("""SELECT city, original_title, display_title FROM curated_works
                             WHERE id='shuiyue-garden'""").fetchone() == ("苏州", "水月间·姑苏园林", "苏州 · 水月间")
        assert db.execute("""SELECT country, region, city FROM curated_works
                             WHERE id='mont-saint-michel'""").fetchone() == ("法国", "诺曼底", "勒蒙圣米歇尔")
        for term, ids in (
            ("苏州", expected[:2]), ("镜池", expected[1:2]), ("水月间·姑苏园林", expected[1:2]),
            ("黄鹤楼", expected[2:3]), ("诺曼底", expected[3:]), ("mont-saint-michel", expected[3:]),
        ):
            assert [x[0] for x in db.execute(lookup, (term,))] == ids, term
print("4 curated works persisted after reopen; repeat migration is idempotent; city, attraction, alias queries pass; intake is untouched.")
