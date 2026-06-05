import re
from datetime import date, timedelta
from typing import Optional

from fastapi import APIRouter

import database
from utils.insight import generate_insight

router = APIRouter(prefix="/daily-table", tags=["daily-table"])
_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


@router.get("")
def daily_table(
    days:  int           = 30,
    start: Optional[str] = None,
    end:   Optional[str] = None,
):
    if start and not _DATE_RE.match(start): start = None
    if end   and not _DATE_RE.match(end):   end   = None

    if start and end:
        filt, fparams = "d.date BETWEEN ? AND ?", [start, end]
    else:
        cutoff = (date.today() - timedelta(days=days)).isoformat() if days > 0 else "1970-01-01"
        filt, fparams = "d.date >= ?", [cutoff]

    conn = database.get_connection()
    rows = conn.execute(
        f"""
        WITH all_dates AS (
            SELECT date FROM daily_log       WHERE date IS NOT NULL
            UNION
            SELECT date FROM garmin_daily    WHERE total_calories IS NOT NULL
            UNION
            SELECT date FROM garmin_steps    WHERE step_count     IS NOT NULL
        )
        SELECT
            d.date,
            dl.weight_kg,
            dl.body_fat_pct,
            gd.active_calories,
            gd.bmr_calories,
            gd.total_calories,
            dl.calories_consumed,
            gs.step_count,
            gsl.sleep_score,
            gsl.duration_mins AS sleep_mins
        FROM   all_dates d
        LEFT JOIN garmin_daily gd  ON gd.date  = d.date
        LEFT JOIN daily_log    dl  ON dl.date  = d.date
        LEFT JOIN garmin_steps gs  ON gs.date  = d.date
        LEFT JOIN garmin_sleep gsl ON gsl.date = d.date
        WHERE  {filt}
        ORDER  BY d.date DESC
        """,
        fparams,
    ).fetchall()
    conn.close()

    rows = [dict(r) for r in rows]

    # Compute day-over-day weight change (rows are DESC so look forward in list)
    for i, row in enumerate(rows):
        prev_w = next(
            (rows[j]["weight_kg"] for j in range(i + 1, len(rows)) if rows[j].get("weight_kg") is not None),
            None,
        )
        wc = round(row["weight_kg"] - prev_w, 2) if row.get("weight_kg") is not None and prev_w is not None else None
        row["insight"] = generate_insight(row, wc)

    return rows


@router.get("/activities/{date}")
def activities_for_date(date: str):
    if not _DATE_RE.match(date):
        return []
    conn = database.get_connection()
    rows = conn.execute(
        """SELECT activity_type, name, duration_mins, distance_km,
                  calories_burned, avg_hr
           FROM   garmin_activities
           WHERE  date = ?
           ORDER  BY COALESCE(calories_burned, 0) DESC""",
        (date,),
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]
