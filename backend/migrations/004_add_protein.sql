-- Migration 004: add protein tracking to daily_log

ALTER TABLE daily_log ADD COLUMN protein_g INTEGER;

INSERT OR IGNORE INTO schema_migrations (version, applied_at)
VALUES (4, datetime('now'));
