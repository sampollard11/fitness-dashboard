#!/usr/bin/env python3
"""
Import weight and body fat % from an Apple Health export into the fitness dashboard.

Usage:
    python3 import_apple_health.py [path/to/export.xml]

If no path is given, defaults to ~/Downloads/apple_health_export/export.xml

Data behaviour:
  - Weight is stored in kg (your export already uses kg — no conversion needed).
  - Body fat is stored as a decimal fraction in Apple Health (0.209 = 20.9%) and
    is converted to a percentage before storing.
  - Multiple entries per day are common (e.g. several scale readings). The script
    keeps the earliest reading of each day as the canonical morning weigh-in.
  - Existing rows in daily_log are never overwritten: if you have already manually
    logged weight or body fat for a date, those values are preserved.
"""

import sys
import sqlite3
from pathlib import Path
from xml.etree.ElementTree import iterparse

# ── Paths ────────────────────────────────────────────────────────────────────

DEFAULT_XML = Path.home() / "Downloads" / "apple_health_export" / "export.xml"
DB_PATH     = Path(__file__).parent / "data" / "fitness.db"

# ── Apple Health record type identifiers ─────────────────────────────────────

WEIGHT_TYPE  = "HKQuantityTypeIdentifierBodyMass"
BODYFAT_TYPE = "HKQuantityTypeIdentifierBodyFatPercentage"


# ── Parsing ───────────────────────────────────────────────────────────────────

def parse_records(xml_path: Path) -> tuple[dict, dict]:
    """
    Stream-parse the export XML and return two dicts keyed by date (YYYY-MM-DD):
        weights   {date: kg_float}
        body_fats {date: pct_float}

    Where multiple readings exist for a day, the earliest (morning) is kept.
    Uses iterparse so the full file is never loaded into memory.
    """
    # {date: (time_str, value)} — time_str used only for picking earliest
    weights:   dict[str, tuple[str, float]] = {}
    body_fats: dict[str, tuple[str, float]] = {}

    print(f"Parsing {xml_path.name} …", flush=True)
    processed = 0

    for _, elem in iterparse(str(xml_path), events=("end",)):
        if elem.tag != "Record":
            elem.clear()
            continue

        rtype = elem.get("type", "")
        if rtype not in (WEIGHT_TYPE, BODYFAT_TYPE):
            elem.clear()
            continue

        raw_date = elem.get("startDate", "")
        date     = raw_date[:10]                              # YYYY-MM-DD
        time     = raw_date[11:19] if len(raw_date) > 10 else "00:00:00"

        try:
            value = float(elem.get("value", ""))
        except (ValueError, TypeError):
            elem.clear()
            continue

        if rtype == WEIGHT_TYPE:
            unit = elem.get("unit", "kg")
            if unit == "lb":
                value = round(value * 0.453592, 2)
            else:
                value = round(value, 2)
            if date not in weights or time < weights[date][0]:
                weights[date] = (time, value)

        elif rtype == BODYFAT_TYPE:
            # Apple Health stores as fraction: 0.209 → 20.9 %
            pct = round(value * 100, 1) if value <= 1.0 else round(value, 1)
            if date not in body_fats or time < body_fats[date][0]:
                body_fats[date] = (time, pct)

        processed += 1
        elem.clear()

    # Strip the time component — we only need the value
    w  = {d: v for d, (_, v) in weights.items()}
    bf = {d: v for d, (_, v) in body_fats.items()}

    print(f"Done. {processed:,} relevant records read.", flush=True)
    return w, bf


# ── Import ────────────────────────────────────────────────────────────────────

def import_to_db(weights: dict, body_fats: dict) -> dict:
    all_dates = sorted(set(weights) | set(body_fats))
    conn = sqlite3.connect(str(DB_PATH))
    inserted = updated = skipped = 0

    for date in all_dates:
        w  = weights.get(date)
        bf = body_fats.get(date)

        row = conn.execute(
            "SELECT weight_kg, body_fat_pct FROM daily_log WHERE date = ?", (date,)
        ).fetchone()

        if row is None:
            conn.execute(
                "INSERT INTO daily_log (date, weight_kg, body_fat_pct) VALUES (?, ?, ?)",
                (date, w, bf),
            )
            inserted += 1
        else:
            existing_w, existing_bf = row
            cols, vals = [], []
            # Only fill in fields that are currently NULL
            if w  is not None and existing_w  is None:
                cols.append("weight_kg = ?");     vals.append(w)
            if bf is not None and existing_bf is None:
                cols.append("body_fat_pct = ?"); vals.append(bf)
            if cols:
                conn.execute(
                    f"UPDATE daily_log SET {', '.join(cols)} WHERE date = ?",
                    vals + [date],
                )
                updated += 1
            else:
                skipped += 1

    conn.commit()
    conn.close()
    return {"inserted": inserted, "updated": updated, "skipped": skipped, "total": len(all_dates)}


# ── Main ──────────────────────────────────────────────────────────────────────

def main():
    xml_path = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_XML

    if not xml_path.exists():
        print(f"Error: file not found — {xml_path}")
        sys.exit(1)

    if not DB_PATH.exists():
        print(f"Error: database not found — {DB_PATH}")
        print("Make sure the backend has been started at least once to create the DB.")
        sys.exit(1)

    weights, body_fats = parse_records(xml_path)

    print(f"\nFound:")
    print(f"  Weight entries:   {len(weights):,} days")
    print(f"  Body fat entries: {len(body_fats):,} days")

    if not weights and not body_fats:
        print("Nothing to import.")
        return

    # Preview — show the 5 most recent dates
    recent = sorted(set(list(weights) + list(body_fats)))[-5:]
    print("\nMost recent entries to be imported:")
    for d in recent:
        w  = f"{weights[d]} kg"   if d in weights   else "—"
        bf = f"{body_fats[d]} %"  if d in body_fats else "—"
        print(f"  {d}   weight: {w:12s}  body fat: {bf}")

    print(f"\nTarget database: {DB_PATH}")
    print("Note: existing manually-entered values will NOT be overwritten.\n")

    confirm = input("Import? (y/n): ").strip().lower()
    if confirm != "y":
        print("Cancelled.")
        return

    result = import_to_db(weights, body_fats)

    print(f"\nImport complete:")
    print(f"  New rows inserted:  {result['inserted']:,}")
    print(f"  Existing rows updated: {result['updated']:,}")
    print(f"  Already had data (skipped): {result['skipped']:,}")
    print(f"  Total dates processed: {result['total']:,}")
    print("\nRefresh the dashboard to see your data.")


if __name__ == "__main__":
    main()
