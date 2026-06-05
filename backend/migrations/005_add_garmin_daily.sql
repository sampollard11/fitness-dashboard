-- Migration 005: daily totals from Garmin (resting + active calories)

CREATE TABLE IF NOT EXISTS garmin_daily (
    date            TEXT PRIMARY KEY,
    total_calories  INTEGER,  -- bmr + active (full TDEE from Garmin)
    active_calories INTEGER,  -- exercise / movement calories only
    bmr_calories    INTEGER   -- resting metabolism calories
);

INSERT OR IGNORE INTO schema_migrations (version, applied_at)
VALUES (5, datetime('now'));
