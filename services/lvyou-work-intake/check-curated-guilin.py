"""Verify Guilin's additive D1 migration on a new on-disk SQLite database."""
from contextlib import closing
from pathlib import Path
import sqlite3
import tempfile

root = Path(__file__).resolve().parent
first = (root / "migrations/001-curated-works.sql").read_text()
guilin = (root / "migrations/002-curated-guilin.sql").read_text()
with tempfile.TemporaryDirectory() as tmp:
    path = Path(tmp) / "guilin-preview.sqlite"
    with closing(sqlite3.connect(path)) as db:
        db.executescript("CREATE TABLE works (id TEXT PRIMARY KEY); INSERT INTO works VALUES ('intake-sentinel');")
        db.executescript(first)
        before = db.execute("SELECT * FROM curated_works ORDER BY display_order").fetchall()
        assert len(before) == 4
        for _ in range(2):
            db.executescript(guilin)
        db.commit()
    with closing(sqlite3.connect(path)) as db:
        after = db.execute("SELECT * FROM curated_works ORDER BY display_order").fetchall()
        assert after[:-1] == before and len(after) == 5
        assert db.execute("SELECT id FROM works").fetchall() == [("intake-sentinel",)]
        record = db.execute("""SELECT country,region,city,cover_path,creator,url
            FROM curated_works WHERE id = 'guilin-online'""").fetchone()
        assert record == ("中国", "广西", "桂林", "/assets/guilin-online-cover.webp", "idoknow 团队", "https://glol.rcpd.cc/")
        assert (root.parent.parent / ("site" + record[3])).is_file()
        for term in ["桂林", "象鼻山", "王城正阳门", "解放桥", "漓江"]:
            assert db.execute("""SELECT id FROM curated_works
                WHERE instr(city || ' ' || search_aliases, ?) > 0""", (term,)).fetchall() == [("guilin-online",)]
print("Guilin persists after reopen; original four rows and intake sentinel unchanged; all five search terms matched.")
