-- Migration 006: add carbohydrate and fat tracking to daily_log

ALTER TABLE daily_log ADD COLUMN carbs_g INTEGER;
ALTER TABLE daily_log ADD COLUMN fat_g   INTEGER;

INSERT OR IGNORE INTO schema_migrations (version, applied_at)
VALUES (6, datetime('now'));
