import re
from datetime import date, timedelta
from typing import Optional

from fastapi import APIRouter

import database
from utils.tdee_calc import calculate_tdee

_DATE_RE = re.compile(r'^\d{4}-\d{2}-\d{2}$')

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


def _cutoff(days: int) -> str:
    if days <= 0:
        return "1970-01-01"
    return (date.today() - timedelta(days=days)).isoformat()


def _scalar(conn, query, *args):
    row = conn.execute(query, args).fetchone()
    return row[0] if row else None


@router.get("/summary")
def summary():
    conn = database.get_connection()
    d7  = _cutoff(7)
    d14 = _cutoff(14)

    latest = conn.execute(
        "SELECT weight_kg, body_fat_pct FROM daily_log ORDER BY date DESC LIMIT 1"
    ).fetchone()
    w = dict(latest) if latest else {}

    # Previous-period values for trend arrows
    prev_weight = _scalar(conn,
        "SELECT weight_kg FROM daily_log WHERE date <= ? AND weight_kg IS NOT NULL ORDER BY date DESC LIMIT 1", d7)
    prev_bf = _scalar(conn,
        "SELECT body_fat_pct FROM daily_log WHERE date <= ? AND body_fat_pct IS NOT NULL ORDER BY date DESC LIMIT 1", d7)

    avg_cal_7d    = _scalar(conn, "SELECT AVG(calories_consumed) FROM daily_log WHERE date > ?", d7)
    avg_cal_prev  = _scalar(conn, "SELECT AVG(calories_consumed) FROM daily_log WHERE date > ? AND date <= ?", d14, d7)
    avg_steps_7d  = _scalar(conn, "SELECT AVG(step_count) FROM garmin_steps WHERE date > ?", d7)
    avg_steps_prev = _scalar(conn, "SELECT AVG(step_count) FROM garmin_steps WHERE date > ? AND date <= ?", d14, d7)

    last_sleep = conn.execute(
        "SELECT duration_mins, sleep_score FROM garmin_sleep ORDER BY date DESC LIMIT 1"
    ).fetchone()
    conn.close()

    def diff(a, b):
        return round(a - b, 1) if a is not None and b is not None else None

    return {
        "weight_kg":        w.get("weight_kg"),
        "body_fat_pct":     w.get("body_fat_pct"),
        "weight_trend":     diff(w.get("weight_kg"), prev_weight),
        "body_fat_trend":   diff(w.get("body_fat_pct"), prev_bf),
        "avg_calories_7d":  round(avg_cal_7d)   if avg_cal_7d   else None,
        "cal_trend":        diff(round(avg_cal_7d) if avg_cal_7d else None, round(avg_cal_prev) if avg_cal_prev else None),
        "avg_steps_7d":     round(avg_steps_7d)  if avg_steps_7d else None,
        "steps_trend":      diff(round(avg_steps_7d) if avg_steps_7d else None, round(avg_steps_prev) if avg_steps_prev else None),
        "last_sleep_mins":  last_sleep["duration_mins"]  if last_sleep else None,
        "last_sleep_score": last_sleep["sleep_score"]    if last_sleep else None,
    }


@router.get("/charts")
def charts(
    days:  int           = 30,
    start: Optional[str] = None,
    end:   Optional[str] = None,
):
    # Validate and sanitise explicit date-range params
    if start and not _DATE_RE.match(start): start = None
    if end   and not _DATE_RE.match(end):   end   = None

    if start and end:
        filt, fparams = "date BETWEEN ? AND ?", [start, end]
    else:
        filt, fparams = "date >= ?", [_cutoff(days)]

    conn = database.get_connection()

    def rows(sql):
        return [dict(r) for r in conn.execute(sql.format(f=filt), fparams).fetchall()]

    data = {
        "weight":            rows("SELECT date, weight_kg AS value FROM daily_log WHERE {f} AND weight_kg IS NOT NULL ORDER BY date"),
        "body_fat":          rows("SELECT date, body_fat_pct AS value FROM daily_log WHERE {f} AND body_fat_pct IS NOT NULL ORDER BY date"),
        "calories_consumed": rows("SELECT date, calories_consumed AS value FROM daily_log WHERE {f} AND calories_consumed IS NOT NULL ORDER BY date"),
        "calories_burned":   rows("SELECT date, total_calories AS value FROM garmin_daily WHERE {f} AND total_calories IS NOT NULL ORDER BY date"),
        "steps":             rows("SELECT date, step_count AS value FROM garmin_steps WHERE {f} ORDER BY date"),
        "sleep":             rows("SELECT date, duration_mins, sleep_score FROM garmin_sleep WHERE {f} ORDER BY date"),
        "resting_hr":        rows("SELECT date, resting_hr AS value FROM garmin_hr WHERE {f} ORDER BY date"),
    }
    conn.close()
    return data


@router.get("/tdee")
def tdee(days: int = 30):
    conn = database.get_connection()
    result = calculate_tdee(conn, days)
    conn.close()
    return result
