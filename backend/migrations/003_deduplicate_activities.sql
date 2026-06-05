-- Migration 003: deduplicate existing activities and add garmin_id for future prevention

-- Remove duplicate rows, keeping the earliest-inserted copy of each activity.
-- Two rows are considered the same if they share date, activity_type, name,
-- and duration (rounded to the nearest minute to absorb float precision).
DELETE FROM garmin_activities
WHERE id NOT IN (
    SELECT MIN(id)
    FROM garmin_activities
    GROUP BY date,
             COALESCE(activity_type, ''),
             COALESCE(name, ''),
             CAST(ROUND(COALESCE(duration_mins, 0)) AS INTEGER)
);

-- Add a column to store Garmin's own activity ID.
-- NULL is allowed for rows synced before this migration.
ALTER TABLE garmin_activities ADD COLUMN garmin_id INTEGER;

-- Partial unique index: duplicate garmin_ids are rejected,
-- but multiple NULLs are allowed (SQLite treats each NULL as distinct).
CREATE UNIQUE INDEX IF NOT EXISTS idx_activities_garmin_id
    ON garmin_activities (garmin_id)
    WHERE garmin_id IS NOT NULL;

INSERT OR IGNORE INTO schema_migrations (version, applied_at)
VALUES (3, datetime('now'));
