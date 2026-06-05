from datetime import date as date_type

from fastapi import APIRouter

import database

_MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
_KM_TO_MI = 0.621371

router = APIRouter(prefix="/performance", tags=["performance"])


def _fastest(conn, min_km: float, max_km: float, target_km: float):
    """
    Find the best implied time for target_km using pace from qualifying runs.
    Accepts activities within [min_km, max_km) to handle GPS variance.
    """
    row = conn.execute(
        """
        SELECT date, name, distance_km, duration_mins,
               duration_mins / distance_km * ? AS implied_mins
        FROM   garmin_activities
        WHERE  activity_type LIKE '%run%'
          AND  distance_km  >= ?
          AND  distance_km  <  ?
          AND  duration_mins > 0
          AND  distance_km   > 0
        ORDER  BY implied_mins ASC
        LIMIT  1
        """,
        (target_km, min_km, max_km),
    ).fetchone()
    return dict(row) if row else None


@router.get("")
def records():
    conn = database.get_connection()

    r5k  = _fastest(conn,  4.5,  6.5,  5.0)
    r10k = _fastest(conn,  9.0, 12.0, 10.0)
    rhm  = _fastest(conn, 19.0, 24.0, 21.1)

    longest = conn.execute(
        """SELECT date, name, distance_km, duration_mins
           FROM   garmin_activities
           WHERE  activity_type LIKE '%run%' AND distance_km IS NOT NULL
           ORDER  BY distance_km DESC LIMIT 1"""
    ).fetchone()

    most_cal = conn.execute(
        """SELECT date, name, activity_type, calories_burned
           FROM   garmin_activities
           WHERE  calories_burned IS NOT NULL
           ORDER  BY calories_burned DESC LIMIT 1"""
    ).fetchone()

    best_steps = conn.execute(
        "SELECT date, step_count FROM garmin_steps ORDER BY step_count DESC LIMIT 1"
    ).fetchone()

    conn.close()
    return {
        "fastest_5k":    r5k,
        "fastest_10k":   r10k,
        "fastest_half":  rhm,
        "longest_run":   dict(longest)    if longest    else None,
        "most_calories": dict(most_cal)   if most_cal   else None,
        "best_steps":    dict(best_steps) if best_steps else None,
    }


@router.get("/years")
def available_years():
    """Return distinct years that have any activity data, newest first."""
    conn = database.get_connection()
    rows = conn.execute(
        "SELECT DISTINCT strftime('%Y', date) AS yr FROM garmin_activities ORDER BY yr DESC"
    ).fetchall()
    conn.close()
    result = [int(r[0]) for r in rows]
    if not result:
        result = [date_type.today().year]
    return result


@router.get("/activity-pivot")
def activity_pivot(year: int = None):
    year = year or date_type.today().year
    conn = database.get_connection()
    rows = conn.execute(
        """SELECT activity_type,
                  CAST(strftime('%m', date) AS INTEGER) AS m,
                  COUNT(*) AS cnt
           FROM   garmin_activities
           WHERE  strftime('%Y', date) = ? AND activity_type IS NOT NULL
           GROUP  BY activity_type, m""",
        (str(year),),
    ).fetchall()

    pivot = {}
    for r in rows:
        t = r["activity_type"]
        pivot.setdefault(t, [0] * 12)[r["m"] - 1] = r["cnt"]

    result = sorted(
        [{"type": t, "months": v, "total": sum(v)} for t, v in pivot.items()],
        key=lambda x: -x["total"],
    )
    col_totals = [sum(row["months"][i] for row in result) for i in range(12)]
    conn.close()
    return {"year": year, "rows": result, "col_totals": col_totals, "grand_total": sum(col_totals)}


@router.get("/running-monthly")
def running_monthly(year: int = None):
    year = year or date_type.today().year
    today = date_type.today()
    conn = database.get_connection()
    rows = conn.execute(
        """SELECT CAST(strftime('%m', date) AS INTEGER) AS m,
                  SUM(distance_km) AS km,
                  COUNT(*) AS runs
           FROM   garmin_activities
           WHERE  strftime('%Y', date) = ?
             AND  activity_type LIKE '%run%'
             AND  distance_km IS NOT NULL
           GROUP  BY m""",
        (str(year),),
    ).fetchall()

    month_data = {i: {"km": 0.0, "runs": 0} for i in range(1, 13)}
    for r in rows:
        month_data[r["m"]] = {"km": round(r["km"], 1), "runs": r["runs"]}

    avg_n = 12 if year < today.year else today.month
    total_km  = sum(month_data[i]["km"] for i in range(1, 13))
    avg_km    = round(sum(month_data[i]["km"] for i in range(1, avg_n + 1)) / avg_n, 1) if avg_n else 0

    conn.close()
    return {
        "year":        year,
        "months":      [
            {"month":  _MONTHS[i - 1],
             "km":     month_data[i]["km"],
             "miles":  round(month_data[i]["km"] * _KM_TO_MI, 1),
             "runs":   month_data[i]["runs"],
             "future": year == today.year and i > today.month}
            for i in range(1, 13)
        ],
        "total_km":    round(total_km, 1),
        "total_miles": round(total_km * _KM_TO_MI, 1),
        "avg_km":      avg_km,
        "avg_miles":   round(avg_km * _KM_TO_MI, 1),
        "avg_n":       avg_n,
    }
