-- Migration 001: initial schema

CREATE TABLE IF NOT EXISTS daily_log (
    date          TEXT PRIMARY KEY,  -- ISO 8601: YYYY-MM-DD
    weight_kg     REAL,
    body_fat_pct  REAL,
    calories_consumed INTEGER,
    notes         TEXT
);

CREATE TABLE IF NOT EXISTS garmin_sleep (
    date          TEXT PRIMARY KEY,
    duration_mins INTEGER,
    deep_mins     INTEGER,
    light_mins    INTEGER,
    rem_mins      INTEGER,
    sleep_score   INTEGER
);

CREATE TABLE IF NOT EXISTS garmin_steps (
    date          TEXT PRIMARY KEY,
    step_count    INTEGER
);

CREATE TABLE IF NOT EXISTS garmin_hr (
    date          TEXT PRIMARY KEY,
    resting_hr    INTEGER
);

CREATE TABLE IF NOT EXISTS garmin_activities (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    date          TEXT NOT NULL,
    activity_type TEXT,
    name          TEXT,
    duration_mins REAL,
    distance_km   REAL,
    calories_burned INTEGER,
    avg_hr        INTEGER
);

CREATE TABLE IF NOT EXISTS feedback (
    id    INTEGER PRIMARY KEY AUTOINCREMENT,
    date  TEXT NOT NULL,
    tag   TEXT,
    note  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS schema_migrations (
    version   INTEGER PRIMARY KEY,
    applied_at TEXT NOT NULL
);

INSERT OR IGNORE INTO schema_migrations (version, applied_at)
VALUES (1, datetime('now'));
