import { useState, useEffect } from 'react'
import { fmtDate, daysSince } from '../utils.js'
import { apiUrl }             from '../api.js'
import ActivityPivot  from '../components/ActivityPivot.jsx'
import RunningMonthly from '../components/RunningMonthly.jsx'

// Format decimal minutes → M:SS or H:MM:SS
const fmtTime = m => {
  if (!m) return '—'
  let h   = Math.floor(m / 60)
  let min = Math.floor(m % 60)
  let sec = Math.round((m % 1) * 60)
  if (sec === 60) { sec = 0; min += 1 }
  if (min === 60) { min = 0; h   += 1 }
  return h > 0
    ? `${h}:${String(min).padStart(2,'0')}:${String(sec).padStart(2,'0')}`
    : `${min}:${String(sec).padStart(2,'0')}`
}

function RecordCard({ label, value, date, note, empty }) {
  return (
    <div style={s.card}>
      <div style={s.label}>{label}</div>
      <div style={{ ...s.value, color: empty ? 'var(--muted)' : 'var(--accent)' }}>{value}</div>
      {(date || note) && !empty && (
        <div style={s.meta}>{[fmtDate(date), daysSince(date), note].filter(Boolean).join(' · ')}</div>
      )}
      {empty && <div style={s.meta}>No data yet</div>}
    </div>
  )
}

export default function Performance() {
  const [data, setData]   = useState(null)
  const [years, setYears] = useState([new Date().getFullYear()])

  useEffect(() => {
    fetch(apiUrl('/performance')).then(r => r.json()).then(setData)
    fetch(apiUrl('/performance/years')).then(r => r.json()).then(setYears)
  }, [])

  const records = [
    {
      label: 'Fastest 5km',
      value: fmtTime(data?.fastest_5k?.implied_mins),
      date:  data?.fastest_5k?.date,
      note:  data?.fastest_5k?.name,
      empty: !data?.fastest_5k,
    },
    {
      label: 'Fastest 10km',
      value: fmtTime(data?.fastest_10k?.implied_mins),
      date:  data?.fastest_10k?.date,
      note:  data?.fastest_10k?.name,
      empty: !data?.fastest_10k,
    },
    {
      label: 'Fastest Half Marathon',
      value: fmtTime(data?.fastest_half?.implied_mins),
      date:  data?.fastest_half?.date,
      note:  data?.fastest_half?.name,
      empty: !data?.fastest_half,
    },
    {
      label: 'Longest Run',
      value: data?.longest_run?.distance_km
        ? `${data.longest_run.distance_km.toFixed(2)} km`
        : '—',
      date:  data?.longest_run?.date,
      note:  data?.longest_run?.name,
      empty: !data?.longest_run,
    },
    {
      label: 'Most Calories (single session)',
      value: data?.most_calories?.calories_burned
        ? `${data.most_calories.calories_burned.toLocaleString()} kcal`
        : '—',
      date:  data?.most_calories?.date,
      note:  data?.most_calories?.name,
      empty: !data?.most_calories,
    },
    {
      label: 'Best Step Day',
      value: data?.best_steps?.step_count
        ? data.best_steps.step_count.toLocaleString()
        : '—',
      date:  data?.best_steps?.date,
      note:  'steps',
      empty: !data?.best_steps,
    },
  ]

  return (
    <div style={s.page}>
      <div style={s.header}>
        <h2 style={s.heading}>Performance Records</h2>
        <p style={s.sub}>Auto-calculated from Garmin activity data · Updates on each sync</p>
      </div>
      <div className="r-perf-grid" style={s.grid}>
        {records.map(r => <RecordCard key={r.label} {...r} />)}
      </div>

      <RunningMonthly years={years} />
      <ActivityPivot  years={years} />
    </div>
  )
}

const s = {
  page:    { padding: '24px 28px' },
  header:  { marginBottom: 20 },
  heading: { fontSize: 16, fontWeight: 500, marginBottom: 4 },
  sub:     { fontSize: 11, color: 'var(--muted)' },
  grid:    { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 },
  card:    { background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 10, padding: 14 },
  label:   { fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--muted)', marginBottom: 8 },
  value:   { fontSize: 28, fontWeight: 500, marginBottom: 6 },
  meta:    { fontSize: 11, color: 'var(--muted)' },
}
