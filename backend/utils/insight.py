"""
Qualitative daily insight generator.

Looks at caloric balance, sleep quality, activity, and day-over-day weight
change to produce a plain-language explanation of weight / body-fat trends.
"""


def generate_insight(row: dict, weight_change: float | None = None) -> dict:
    """
    Args:
        row          – dict with calories_consumed, total_calories, active_calories,
                       sleep_score, step_count, weight_kg, body_fat_pct
        weight_change – kg difference from the previous weigh-in (positive = gained)

    Returns:
        {'text': str, 'category': 'good'|'bad'|'mixed'|'neutral'|'muted'}
    """
    consumed     = row.get("calories_consumed")
    total_burned = row.get("total_calories")
    active_cal   = row.get("active_calories")
    sleep_score  = row.get("sleep_score")
    steps        = row.get("step_count")

    parts    = []
    category = "neutral"

    # ── 1. Caloric balance — primary driver of weight change ─────────────────
    if consumed is not None and total_burned is not None:
        net = consumed - total_burned
        if net >= 500:
            parts.append(f"Large surplus +{net:,} kcal — weight gain likely")
            category = "bad"
        elif net >= 150:
            parts.append(f"Surplus +{net:,} kcal")
            category = "bad"
        elif net <= -500:
            parts.append(f"Large deficit {net:,} kcal — fat loss favoured")
            category = "good"
        elif net <= -150:
            parts.append(f"Deficit {net:,} kcal")
            category = "good"
        else:
            parts.append(f"Calories balanced ({net:+,} kcal)")
    elif consumed is None and total_burned is not None:
        parts.append(f"Burned {total_burned:,} kcal — intake not logged")
        category = "muted"
    elif consumed is not None:
        parts.append(f"Consumed {consumed:,} kcal — no Garmin burn data yet")
        category = "muted"
    else:
        return {"text": "—", "category": "muted"}

    # ── 2. Weight change context ─────────────────────────────────────────────
    if weight_change is not None and abs(weight_change) >= 0.1:
        wc  = round(weight_change, 2)
        tag = f"{wc:+.1f} kg vs prev weigh-in"
        if consumed is not None and total_burned is not None:
            net = consumed - total_burned
            if wc > 0 and net < 0:
                tag = f"weight {wc:+.1f} kg despite deficit — likely water / glycogen"
            elif wc < 0 and net > 0:
                tag = f"weight {wc:+.1f} kg despite surplus — hydration or timing"
        parts.append(tag)

    # ── 3. Sleep — affects cortisol, hunger hormones, recovery ───────────────
    if sleep_score is not None:
        if sleep_score < 50:
            parts.append(f"poor sleep ({sleep_score}) raises cortisol → water retention & hunger")
            if category in ("good", "neutral"):
                category = "mixed"
        elif sleep_score < 65:
            parts.append(f"below-average sleep ({sleep_score}) — recovery impaired")
        elif sleep_score >= 80:
            parts.append(f"good sleep ({sleep_score}) supports fat metabolism")

    # ── 4. Activity signals ───────────────────────────────────────────────────
    if active_cal and active_cal >= 700:
        parts.append(f"high activity ({active_cal:,} active kcal)")
    if steps:
        if steps >= 15000:
            parts.append(f"very active day ({steps:,} steps)")
        elif steps < 3000 and consumed is not None:
            parts.append(f"sedentary day ({steps:,} steps) — low NEAT")

    return {"text": " · ".join(parts), "category": category}
