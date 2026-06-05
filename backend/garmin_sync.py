import sqlite3
import time
from datetime import date, timedelta
from typing import Optional

import database
from garmin_client import get_client


def _mins(secs: Optional[int]) -> Optional[int]:
    return round(secs / 60) if secs else None


def _sync_sleep(conn: sqlite3.Connection, client, d: str) -> None:
    data = (client.get_sleep_data(d) or {}).get("dailySleepDTO") or {}
    scores = data.get("sleepScores") or {}
    overall = scores.get("overall") or {}
    score = overall.get("value") if isinstance(overall, dict) else overall
    conn.execute(
        """INSERT OR REPLACE INTO garmin_sleep
           (date, duration_mins, deep_mins, light_mins, rem_mins, sleep_score)
           VALUES (?, ?, ?, ?, ?, ?)""",
        (
            d,
            _mins(data.get("sleepTimeSeconds")),
            _mins(data.get("deepSleepSeconds")),
            _mins(data.get("lightSleepSeconds")),
            _mins(data.get("remSleepSeconds")),
            score,
        ),
    )


def _sync_steps(conn: sqlite3.Connection, client, d: str) -> None:
    entries = client.get_steps_data(d) or []
    total = sum(e.get("steps", 0) for e in entries if isinstance(e, dict))
    if total:
        conn.execute(
            "INSERT OR REPLACE INTO garmin_steps (date, step_count) VALUES (?, ?)",
            (d, total),
        )


def _sync_hr(conn: sqlite3.Connection, client, d: str) -> None:
    data = client.get_heart_rates(d) or {}
    rhr = data.get("restingHeartRate")
    if rhr:
        conn.execute(
            "INSERT OR REPLACE INTO garmin_hr (date, resting_hr) VALUES (?, ?)",
            (d, rhr),
        )


def _sync_daily_stats(conn: sqlite3.Connection, client, d: str) -> None:
    """Pull total daily calorie burn from Garmin (resting + active).
    get_stats() returns the full daily summary including BMR calories,
    which activities alone do not capture.
    """
    data = client.get_stats(d) or {}
    total  = data.get("totalKilocalories")
    active = data.get("activeKilocalories")
    bmr    = data.get("bmrKilocalories")
    if total:
        conn.execute(
            """INSERT OR REPLACE INTO garmin_daily
               (date, total_calories, active_calories, bmr_calories)
               VALUES (?, ?, ?, ?)""",
            (d, int(total), int(active) if active else None, int(bmr) if bmr else None),
        )


def _sync_activities(
    conn: sqlite3.Connection, client, start: str, end: str
) -> None:
    activities = client.get_activities_by_date(start, end) or []
    for a in activities:
        dist_m    = a.get("distance")
        garmin_id = a.get("activityId")
        conn.execute(
            """INSERT OR IGNORE INTO garmin_activities
                   (garmin_id, date, activity_type, name, duration_mins,
                    distance_km, calories_burned, avg_hr)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                garmin_id,
                (a.get("startTimeLocal") or "")[:10],
                (a.get("activityType") or {}).get("typeKey"),
                a.get("activityName"),
                round(a.get("duration", 0) / 60, 1) or None,
                round(dist_m / 1000, 3) if dist_m else None,
                a.get("calories"),
                a.get("averageHR"),
            ),
        )


def sync_range(start: date, end: date) -> dict:
    total_days = (end - start).days + 1
    client = get_client()
    conn = database.get_connection()
    days_synced = 0
    errors = []

    print(f"Syncing {total_days} days ({start} → {end})…", flush=True)

    current = start
    while current <= end:
        d = current.isoformat()
        try:
            with conn:
                _sync_sleep(conn, client, d)
                _sync_steps(conn, client, d)
                _sync_hr(conn, client, d)
                _sync_daily_stats(conn, client, d)
            days_synced += 1
        except Exception as exc:
            errors.append({"date": d, "error": str(exc)})
        current += timedelta(days=1)
        time.sleep(0.3)  # respect Garmin rate limits

        # Print progress every 30 days
        if days_synced % 30 == 0:
            pct = round(days_synced / total_days * 100)
            print(f"  {days_synced}/{total_days} days ({pct}%)…", flush=True)

    print("Fetching activities…", flush=True)
    try:
        with conn:
            _sync_activities(conn, client, start.isoformat(), end.isoformat())
    except Exception as exc:
        errors.append({"date": "activities", "error": str(exc)})

    conn.close()
    print(f"Done. {days_synced} days synced, {len(errors)} errors.", flush=True)
    for e in errors:
        print(f"  ERROR [{e['date']}]: {e['error']}", flush=True)
    return {"days_synced": days_synced, "errors": errors}


def sync_recent() -> dict:
    end = date.today()
    start = end - timedelta(days=7)
    return sync_range(start, end)


def backfill() -> dict:
    end = date.today() - timedelta(days=1)
    start = end - timedelta(days=365 * 2)
    return sync_range(start, end)
