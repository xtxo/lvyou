-- LVYOU.APP travel stamps v1. Idempotent, additive D1 setup. No visitor seeds.
-- Each statement can also be applied separately in the order below.
CREATE TABLE IF NOT EXISTS lv_visit_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  limiter_salt TEXT NOT NULL CHECK (length(limiter_salt) = 64)
);

INSERT OR IGNORE INTO lv_visit_settings (id, limiter_salt)
VALUES (1, lower(hex(randomblob(32))));

-- Append-only. Ordinals are dense per scene; never UPDATE, DELETE or reseed
-- the ledger. PK supports an index-end lookup for the latest stamp.
CREATE TABLE IF NOT EXISTS lv_visit_stamps (
  scene TEXT NOT NULL CHECK (length(scene) BETWEEN 1 AND 48),
  ordinal INTEGER NOT NULL CHECK (ordinal > 0 AND typeof(ordinal) = 'integer'),
  receipt_hash TEXT NOT NULL CHECK (length(receipt_hash) = 64),
  PRIMARY KEY (scene, ordinal),
  UNIQUE (scene, receipt_hash)
) WITHOUT ROWID;

-- Not joined to stamps. HMAC rotates by hour AND scene. No receipt or IP here.
CREATE TABLE IF NOT EXISTS lv_visit_limits (
  bucket INTEGER NOT NULL,
  rate_key TEXT NOT NULL CHECK (length(rate_key) = 64),
  used INTEGER NOT NULL CHECK (used > 0),
  PRIMARY KEY (bucket, rate_key)
);
