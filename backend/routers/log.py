from datetime import date as date_type
from typing import Optional

from fastapi import APIRouter
from pydantic import BaseModel

import database

router = APIRouter(prefix="/log", tags=["log"])


class LogEntry(BaseModel):
    date:              Optional[str]   = None
    weight_kg:         Optional[float] = None
    body_fat_pct:      Optional[float] = None
    calories_consumed: Optional[int]   = None
    protein_g:         Optional[int]   = None
    carbs_g:           Optional[int]   = None
    fat_g:             Optional[int]   = None
    notes:             Optional[str]   = None
    had_alcohol:       Optional[bool]  = False
    alcohol_notes:     Optional[str]   = None


@router.post("")
def upsert_log(entry: LogEntry):
    d = entry.date or date_type.today().isoformat()
    conn = database.get_connection()
    with conn:
        conn.execute(
            """
            INSERT INTO daily_log
                (date, weight_kg, body_fat_pct, calories_consumed, protein_g,
                 carbs_g, fat_g, notes, had_alcohol, alcohol_notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(date) DO UPDATE SET
                weight_kg         = COALESCE(excluded.weight_kg,         weight_kg),
                body_fat_pct      = COALESCE(excluded.body_fat_pct,      body_fat_pct),
                calories_consumed = COALESCE(excluded.calories_consumed, calories_consumed),
                protein_g         = COALESCE(excluded.protein_g,         protein_g),
                carbs_g           = COALESCE(excluded.carbs_g,           carbs_g),
                fat_g             = COALESCE(excluded.fat_g,             fat_g),
                notes             = COALESCE(excluded.notes,             notes),
                had_alcohol       = MAX(excluded.had_alcohol,            had_alcohol),
                alcohol_notes     = COALESCE(excluded.alcohol_notes,     alcohol_notes)
            """,
            (d, entry.weight_kg, entry.body_fat_pct, entry.calories_consumed,
             entry.protein_g, entry.carbs_g, entry.fat_g,
             entry.notes, int(entry.had_alcohol or 0), entry.alcohol_notes),
        )
    conn.close()
    return {"date": d}


@router.get("")
def get_log(days: int = 7):
    conn = database.get_connection()
    rows = conn.execute(
        """
        SELECT date, weight_kg, body_fat_pct, calories_consumed,
               protein_g, carbs_g, fat_g, notes, had_alcohol, alcohol_notes
        FROM   daily_log
        ORDER  BY date DESC
        LIMIT  ?
        """,
        (days,),
    ).fetchall()
    conn.close()
    return [dict(row) for row in rows]
