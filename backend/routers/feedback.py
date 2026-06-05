from datetime import date as date_type
from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

import database

router = APIRouter(prefix="/feedback", tags=["feedback"])


class FeedbackEntry(BaseModel):
    date: Optional[str] = None
    tag:  Optional[str] = None
    note: str


@router.post("")
def create(entry: FeedbackEntry):
    d = entry.date or date_type.today().isoformat()
    conn = database.get_connection()
    with conn:
        cur = conn.execute(
            "INSERT INTO feedback (date, tag, note) VALUES (?, ?, ?)",
            (d, entry.tag, entry.note),
        )
    conn.close()
    return {"id": cur.lastrowid, "date": d}


@router.get("")
def list_all():
    conn = database.get_connection()
    rows = conn.execute(
        "SELECT id, date, tag, note FROM feedback ORDER BY date DESC, id DESC"
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


@router.delete("/{entry_id}")
def delete(entry_id: int):
    conn = database.get_connection()
    with conn:
        cur = conn.execute("DELETE FROM feedback WHERE id = ?", (entry_id,))
    conn.close()
    if cur.rowcount == 0:
        raise HTTPException(status_code=404, detail="Entry not found")
    return {"deleted": entry_id}
