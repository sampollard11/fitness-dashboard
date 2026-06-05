-- Migration 002: add alcohol tracking to daily_log

ALTER TABLE daily_log ADD COLUMN had_alcohol  INTEGER NOT NULL DEFAULT 0;
ALTER TABLE daily_log ADD COLUMN alcohol_notes TEXT;

INSERT OR IGNORE INTO schema_migrations (version, applied_at)
VALUES (2, datetime('now'));
