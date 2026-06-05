import { useState, useEffect, useMemo } from 'react'
import StatCard from '../components/StatCard.jsx'
import { WeightChart, BodyFatChart }  from '../components/charts/WeightBodyFatCharts.jsx'
import { CaloriesChart, NetCaloriesChart, StepsChart } from '../components/charts/CaloriesStepsCharts.jsx'
import { SleepChart, RestingHRChart } from '../components/charts/SleepHRCharts.jsx'
import TDEEPanel                      from '../components/TDEEPanel.jsx'
import { MONTHS }                     from '../utils.js'
import { apiUrl }                     from '../api.js'

const RANGES = [
  { label: '7d',   days: 7   },
  { label: '30d',  days: 30  },
  { label: '90d',  days: 90  },
  { label: '180d', days: 180 },
  { label: '1yr',  days: 365 },
  { label: 'All',  days: 0   },
]

const fmtSleep = mins => {
  if (!mins) return '—'
  const h = Math.floor(mins / 60), m = mins % 60
  return m ? `${h}h ${m}m` : `${h}h`
}

const mergeCalories = (consumed = [], burned = []) => {
  const map = {}
  consumed.forEach(d => { map[d.date] = { date: d.date, consumed: d.value } })
  burned.forEach(d => { map[d.date] = { ...(map[d.date] ?? { date: d.date }), burned: d.value } })
  return Object.values(map)
    .map(d => ({ ...d, net: d.consumed != null && d.burned != null ? d.consumed - d.burned : null }))
    .sort((a, b) => a.date.localeCompare(b.date))
}

export default function Dashboard() {
  const [summary, setSummary]       = useState(null)
  const [charts, setCharts]         = useState(null)
  const [range, setRange]           = useState(30)
  const [monthFilter, setMonthFilter] = useState('')

  // Generate last 24 months as dropdown options
  const monthOptions = useMemo(() => {
    const opts = []
    const now = new Date()
    for (let i = 0; i < 24; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const val = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      opts.push({ value: val, label: `${MONTHS[d.getMonth()]}-${String(d.getFullYear()).slice(2)}` })
    }
    return opts
  }, [])

  useEffect(() => {
    fetch(apiUrl('/dashboard/summary')).then(r => r.json()).then(setSummary)
  }, [])

  useEffect(() => {
    let url
    if (monthFilter) {
      const [y, m] = monthFilter.split('-')
      const lastDay = new Date(parseInt(y), parseInt(m), 0).getDate()
      const start = `${y}-${m}-01`
      const end   = `${y}-${m}-${String(lastDay).padStart(2, '0')}`
      url = apiUrl(`/dashboard/charts?start=${start}&end=${end}`)
    } else {
      url = apiUrl(`/dashboard/charts?days=${range}`)
    }
    fetch(url).then(r => r.json()).then(setCharts)
  }, [range, monthFilter])

  const calories = charts ? mergeCalories(charts.calories_consumed, charts.calories_burned) : []

  return (
    <div className="r-page" style={s.page}>

      {/* ── Stat cards ── */}
      <div className="r-stat-grid" style={s.cardRow}>
        <StatCard label="Weight"       value={summary?.weight_kg    != null ? `${summary.weight_kg} kg`   : '—'} trend={summary?.weight_trend}   />
        <StatCard label="Body Fat"     value={summary?.body_fat_pct != null ? `${summary.body_fat_pct}%`  : '—'} trend={summary?.body_fat_trend} />
        <StatCard label="Avg Calories" value={summary?.avg_calories_7d?.toLocaleString() ?? '—'}                 trend={summary?.cal_trend}      trendUpGood={false} />
        <StatCard label="Avg Steps"    value={summary?.avg_steps_7d?.toLocaleString()    ?? '—'}                 trend={summary?.steps_trend}    trendUpGood note="Goal: 12,000 / day" />
        <StatCard label="Last Sleep"   value={fmtSleep(summary?.last_sleep_mins)} />
      </div>

      {/* ── Time range + month filter ── */}
      <div className="r-range-row" style={s.rangeRow}>
        {RANGES.map(r => (
          <button key={r.days}
            style={{ ...s.rangeBtn, ...(range === r.days && !monthFilter ? s.rangeActive : {}) }}
            onClick={() => { setRange(r.days); setMonthFilter('') }}>
            {r.label}
          </button>
        ))}
        <div style={{ marginLeft: 'auto' }}>
          <select style={{ ...s.rangeBtn, ...(monthFilter ? s.rangeActive : {}), cursor: 'pointer' }}
            value={monthFilter}
            onChange={e => setMonthFilter(e.target.value)}>
            <option value="">By month…</option>
            {monthOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      </div>

      {/* ── 2-column chart grid ── */}
      <div className="r-chart-grid" style={s.grid}>
        <WeightChart      data={charts?.weight   ?? []} />
        <BodyFatChart     data={charts?.body_fat ?? []} />
        <CaloriesChart    data={calories} />
        <NetCaloriesChart data={calories} />
      </div>

      {/* ── Steps (full width below calories row) ── */}
      <div style={s.full}><StepsChart data={charts?.steps ?? []} /></div>

      {/* ── Full-width charts ── */}
      <div style={s.full}><SleepChart     data={charts?.sleep      ?? []} /></div>
      <div style={s.full}><RestingHRChart data={charts?.resting_hr ?? []} /></div>

      {/* ── TDEE calculator ── */}
      <TDEEPanel />

    </div>
  )
}

const s = {
  page:        { padding: '24px 28px' },
  cardRow:     { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12, marginBottom: 20 },
  rangeRow:    { display: 'flex', gap: 6, alignItems: 'center', marginBottom: 16 },
  rangeBtn:    { background: 'transparent', border: '0.5px solid var(--border)', color: 'var(--muted)', padding: '5px 12px', borderRadius: 6, fontSize: 12 },
  rangeActive: { color: 'var(--accent)', borderColor: 'var(--accent)', background: 'rgba(0,212,170,0.08)' },
  grid:        { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 },
  full:        { marginBottom: 12 },
}
