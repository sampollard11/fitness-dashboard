import { useState, useEffect } from 'react'
import { apiUrl } from '../api.js'

const WINDOWS = [
  { label: '14 days', days: 14 },
  { label: '30 days', days: 30 },
  { label: '60 days', days: 60 },
  { label: '90 days', days: 90 },
]

function Stat({ label, value, accent }) {
  return (
    <div style={s.stat}>
      <div style={s.statLabel}>{label}</div>
      <div style={{ ...s.statValue, color: accent ? 'var(--accent)' : 'var(--text)' }}>{value ?? '—'}</div>
    </div>
  )
}

export default function TDEEPanel() {
  const [days, setDays] = useState(30)
  const [data, setData] = useState(null)

  useEffect(() => {
    fetch(apiUrl(`/dashboard/tdee?days=${days}`)).then(r => r.json()).then(setData)
  }, [days])

  const coverage   = data ? Math.round((data.consumed_log_days / days) * 100) : null
  const surplusStr = data?.daily_surplus_kcal != null
    ? `${data.daily_surplus_kcal > 0 ? '+' : ''}${data.daily_surplus_kcal} kcal/day`
    : null
  const changeStr  = data?.weight_change_kg != null
    ? `${data.weight_change_kg > 0 ? '+' : ''}${data.weight_change_kg} kg`
    : null

  return (
    <div style={s.card}>
      <div style={s.topBar}>
        <div>
          <div style={s.cardLabel}>Maintenance Calories — TDEE Estimate</div>
          <div style={s.sub}>Rolling calculation from your calorie log and weight trend</div>
        </div>
        <select style={s.select} value={days} onChange={e => setDays(Number(e.target.value))}>
          {WINDOWS.map(w => <option key={w.days} value={w.days}>{w.label}</option>)}
        </select>
      </div>

      <div className="r-tdee-grid" style={s.grid}>
        <Stat label="TDEE Estimate"         value={data?.tdee_estimate        != null ? `${data.tdee_estimate.toLocaleString()} kcal`        : null} accent />
        <Stat label="Avg Consumed"          value={data?.avg_calories_consumed != null ? `${data.avg_calories_consumed.toLocaleString()} kcal` : null} />
        <Stat label="Avg Burned (Garmin)"   value={data?.avg_calories_burned   != null ? `${data.avg_calories_burned.toLocaleString()} kcal`   : null} />
        <Stat label={`Weight Change`}       value={changeStr} />
        <Stat label="Daily Surplus/Deficit" value={surplusStr} />
        <Stat label="Log Coverage"          value={coverage != null ? `${coverage}% (${data.consumed_log_days} / ${days} days)` : null} />
      </div>

      <div style={s.method}>
        <strong style={{ color: 'var(--text)' }}>How this is calculated: </strong>
        If your weight was stable, TDEE ≈ average calories consumed.
        Weight change is converted using 1 kg ≈ 7,700 kcal, then subtracted from your average intake.
        {' '}<code style={s.code}>TDEE = avg_consumed − (Δweight_kg ÷ days × 7,700)</code>
        {' '}Accuracy improves with consistent daily logging and weigh-ins over at least 14 days.
      </div>
    </div>
  )
}

const s = {
  card:      { background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 10, padding: 14 },
  topBar:    { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 },
  cardLabel: { fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--muted)', marginBottom: 4 },
  sub:       { fontSize: 12, color: 'var(--muted)' },
  select:    { background: 'var(--bg)', border: '0.5px solid var(--border)', borderRadius: 6, color: 'var(--text)', padding: '6px 10px', fontSize: 13 },
  grid:      { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 14 },
  stat:      { background: 'var(--bg)', borderRadius: 8, padding: '10px 12px' },
  statLabel: { fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--muted)', marginBottom: 4 },
  statValue: { fontSize: 18, fontWeight: 500 },
  method:    { fontSize: 12, color: 'var(--muted)', lineHeight: 1.7, borderTop: '0.5px solid var(--border)', paddingTop: 12 },
  code:      { background: 'rgba(0,212,170,0.1)', color: 'var(--accent)', padding: '1px 5px', borderRadius: 3, fontFamily: 'monospace', fontSize: 11 },
}
