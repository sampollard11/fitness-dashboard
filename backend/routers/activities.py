from typing import Optional

from fastapi import APIRouter

import database

router = APIRouter(prefix="/activities", tags=["activities"])

# Whitelist prevents SQL injection on dynamic ORDER BY column
_SORTABLE = {"date", "activity_type", "name", "duration_mins", "distance_km", "calories_burned", "avg_hr"}


@router.get("")
def list_activities(
    page: int = 1,
    page_size: int = 20,
    sort: str = "date",
    order: str = "desc",
    type: Optional[str] = None,
):
    sort_col = sort if sort in _SORTABLE else "date"
    sort_dir = "DESC" if order.lower() == "desc" else "ASC"

    where = "WHERE activity_type = ?" if type else ""
    args: list = [type] if type else []

    conn = database.get_connection()

    total = conn.execute(
        f"SELECT COUNT(*) FROM garmin_activities {where}", args
    ).fetchone()[0]

    offset = (page - 1) * page_size
    rows = conn.execute(
        f"""
        SELECT id, date, activity_type, name,
               duration_mins, distance_km, calories_burned, avg_hr
        FROM   garmin_activities
        {where}
        ORDER  BY {sort_col} {sort_dir}
        LIMIT  ? OFFSET ?
        """,
        args + [page_size, offset],
    ).fetchall()

    conn.close()
    return {
        "total":      total,
        "page":       page,
        "page_size":  page_size,
        "pages":      max(1, (total + page_size - 1) // page_size),
        "activities": [dict(r) for r in rows],
    }


@router.get("/types")
def activity_types():
    conn = database.get_connection()
    rows = conn.execute(
        """SELECT DISTINCT activity_type FROM garmin_activities
           WHERE activity_type IS NOT NULL ORDER BY activity_type"""
    ).fetchall()
    conn.close()
    return [r[0] for r in rows]
