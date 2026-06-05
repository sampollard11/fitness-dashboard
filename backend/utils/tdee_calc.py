"""
TDEE (Total Daily Energy Expenditure) estimation from weight and calorie log data.

Method
------
If weight was stable over the window, TDEE ≈ average calories consumed.
If weight changed, we adjust using the caloric value of body mass:

    1 kg of body mass ≈ 7,700 kcal  (established physiological approximation)

    daily_surplus  = (weight_change_kg / days) × 7,700
    tdee_estimate  = avg_calories_consumed − daily_surplus

Examples:
  Ate 2,200 kcal/day, gained 0.5 kg over 30 days →
      daily_surplus = (0.5/30) × 7700 = +128 kcal/day
      TDEE = 2200 − 128 = 2,072  (true maintenance was lower; ate above it)

  Ate 2,200 kcal/day, lost 0.5 kg over 30 days →
      daily_surplus = (−0.5/30) × 7700 = −128 kcal/day
      TDEE = 2200 − (−128) = 2,328  (true maintenance was higher; ate below it)

Accuracy improves with: more logged days, consistent morning weigh-ins,
and a window long enough to smooth daily weight fluctuations (≥ 14 days).
"""

import sqlite3
from datetime import date, timedelta


def calculate_tdee(conn: sqlite3.Connection, days: int) -> dict:
    cutoff = (date.today() - timedelta(days=days)).isoformat()

    # Average calories consumed over the window
    row = conn.execute(
        """SELECT AVG(calories_consumed), COUNT(*)
           FROM daily_log
           WHERE date >= ? AND calories_consumed IS NOT NULL""",
        (cutoff,),
    ).fetchone()
    avg_consumed  = row[0]
    consumed_days = row[1]

    # Average daily calories burned (Garmin activities, summed per day)
    row = conn.execute(
        """SELECT AVG(daily_burned) FROM (
               SELECT SUM(calories_burned) AS daily_burned
               FROM   garmin_activities
               WHERE  date >= ?
               GROUP  BY date
           )""",
        (cutoff,),
    ).fetchone()
    avg_burned = row[0]

    # First and last body-weight entries in the window
    first_w = conn.execute(
        "SELECT weight_kg FROM daily_log WHERE date >= ? AND weight_kg IS NOT NULL ORDER BY date ASC  LIMIT 1",
        (cutoff,),
    ).fetchone()
    last_w = conn.execute(
        "SELECT weight_kg FROM daily_log WHERE weight_kg IS NOT NULL ORDER BY date DESC LIMIT 1",
    ).fetchone()

    weight_change  = None
    daily_surplus  = None
    tdee_estimate  = None

    if first_w and last_w and avg_consumed:
        weight_change = round(last_w[0] - first_w[0], 2)
        daily_surplus = round((weight_change / days) * 7700, 1)
        tdee_estimate = round(avg_consumed - daily_surplus)

    return {
        "days":                 days,
        "avg_calories_consumed": round(avg_consumed) if avg_consumed else None,
        "avg_calories_burned":   round(avg_burned)   if avg_burned   else None,
        "consumed_log_days":    consumed_days,
        "weight_start":         first_w[0] if first_w else None,
        "weight_end":           last_w[0]  if last_w  else None,
        "weight_change_kg":     weight_change,
        "daily_surplus_kcal":   daily_surplus,
        "tdee_estimate":        tdee_estimate,
    }
