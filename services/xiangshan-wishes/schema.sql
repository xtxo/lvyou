-- Dedicated D1 database. Run this entire file or split at blank lines (not at
-- the semicolons inside triggers). Safe to apply again without resetting state.
CREATE TABLE IF NOT EXISTS xs_settings (
  singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
  limiter_salt TEXT NOT NULL CHECK (length(limiter_salt) = 64),
  approved_count INTEGER NOT NULL DEFAULT 0 CHECK (approved_count >= 0)
);

INSERT OR IGNORE INTO xs_settings(singleton, limiter_salt)
VALUES (1, lower(hex(randomblob(32))));

-- preset_id is resolved to fixed copy by the Worker. Handwritten text enters
-- only pending_text. The operator must explicitly move it to public_text.
CREATE TABLE IF NOT EXISTS xs_wishes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_hash TEXT UNIQUE NOT NULL CHECK (length(request_hash) = 64),
  rate_key TEXT CHECK (rate_key IS NULL OR length(rate_key) = 64),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  reviewed_at TEXT,
  preset_id TEXT CHECK (preset_id IS NULL OR preset_id IN ('peace','health','study','love','journey','dream')),
  pending_text TEXT CHECK (pending_text IS NULL OR length(pending_text) BETWEEN 2 AND 40),
  public_text TEXT CHECK (public_text IS NULL OR length(public_text) BETWEEN 2 AND 40),
  CHECK (
    (status = 'pending' AND reviewed_at IS NULL AND preset_id IS NULL
      AND pending_text IS NOT NULL AND public_text IS NULL) OR
    (status = 'approved' AND reviewed_at IS NOT NULL AND pending_text IS NULL AND (
      (preset_id IS NOT NULL AND public_text IS NULL) OR
      (preset_id IS NULL AND public_text IS NOT NULL))) OR
    (status = 'rejected' AND reviewed_at IS NOT NULL
      AND pending_text IS NULL AND public_text IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS xs_wishes_feed ON xs_wishes(reviewed_at DESC, id DESC)
WHERE status = 'approved' AND reviewed_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS xs_wishes_queue ON xs_wishes(id) WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS xs_wishes_limiter ON xs_wishes(rate_key, preset_id)
WHERE rate_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS xs_wishes_expiry ON xs_wishes(created_at)
WHERE rate_key IS NOT NULL;

-- Keep reads bounded even on busy days. Trigger effects are atomic with the
-- write that caused them, including private approval, withdrawal and cleanup.
CREATE TRIGGER IF NOT EXISTS xs_count_insert AFTER INSERT ON xs_wishes
WHEN NEW.status = 'approved'
BEGIN
  UPDATE xs_settings SET approved_count = approved_count + 1 WHERE singleton = 1;
END;

CREATE TRIGGER IF NOT EXISTS xs_count_change AFTER UPDATE OF status ON xs_wishes
WHEN OLD.status <> NEW.status
BEGIN
  UPDATE xs_settings SET approved_count = approved_count
    + (NEW.status = 'approved') - (OLD.status = 'approved') WHERE singleton = 1;
END;

CREATE TRIGGER IF NOT EXISTS xs_count_delete AFTER DELETE ON xs_wishes
WHEN OLD.status = 'approved'
BEGIN
  UPDATE xs_settings SET approved_count = approved_count - 1 WHERE singleton = 1;
END;
