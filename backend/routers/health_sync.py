from datetime import date as date_type
from typing import Optional

from fastapi import APIRouter
from pydantic import BaseModel

import database

router = APIRouter(prefix="/health-sync", tags=["health-sync"])


class HealthSyncPayload(BaseModel):
    date:         Optional[str]   = None
    weight_kg:    Optional[float] = None   # preferred — already metric
    weight_lb:    Optional[float] = None   # fallback if iPhone uses imperial
    body_fat_pct: Optional[float] = None   # as a percentage, e.g. 21.1


@router.post("")
def health_sync(payload: HealthSyncPayload):
    d = payload.date or date_type.today().isoformat()

    # Convert lbs → kg if metric weight wasn't provided
    weight = payload.weight_kg
    if weight is None and payload.weight_lb is not None:
        weight = round(payload.weight_lb * 0.453592, 2)

    # Apple Health Shortcuts return body fat as a decimal on some iOS versions
    # (0.211 instead of 21.1) — normalise if needed
    bf = payload.body_fat_pct
    if bf is not None and bf <= 1.0:
        bf = round(bf * 100, 1)
    elif bf is not None:
        bf = round(bf, 1)

    if weight is None and bf is None:
        return {"status": "nothing to save", "date": d}

    conn = database.get_connection()
    with conn:
        conn.execute(
            """
            INSERT INTO daily_log (date, weight_kg, body_fat_pct)
            VALUES (?, ?, ?)
            ON CONFLICT(date) DO UPDATE SET
                weight_kg    = COALESCE(excluded.weight_kg,    weight_kg),
                body_fat_pct = COALESCE(excluded.body_fat_pct, body_fat_pct)
            """,
            (d, weight, bf),
        )
    conn.close()

    return {
        "status":       "ok",
        "date":         d,
        "weight_kg":    weight,
        "body_fat_pct": bf,
    }
