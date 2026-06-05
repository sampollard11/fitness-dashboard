import React, { useState, useEffect } from 'react'
import { fmtDate, activityLabel } from '../utils.js'
import { apiUrl }                 from '../api.js'

const RANGES = [
  { label: '7d',  days: 7  },
  { label: '30d', days: 30 },
  { label: '90d', days: 90 },
  { label: 'All', days: 0  },
]

const INSIGHT_COLOR = { good: '#00d4aa', bad: '#e05555', mixed: '#e8a03a', neutral: '#6b7080', muted: '#3a3f52' }
const sleepColor    = sc => sc >= 75 ? '#00d4aa' : sc >= 50 ? '#e8a03a' : '#e05555'
const fmtDur        = m => { if (!m) return '—'; const h = Math.floor(m/60), mn = Math.round(m%60); return h ? `${h}h ${mn}m` : `${mn}m` }
const NCOLS         = 11

function ExpandedRow({ row, activities }) {
  if (activities === null) return (
    <tr><td colSpan={NCOLS} style={s.xCell}>
      <div style={s.xWrap}><span style={{ color: 'var(--muted)', fontSize: 12 }}>Loading…</span></div>
    </td></tr>
  )

  const actSum     = activities.reduce((t, a) => t + (a.calories_burned || 0), 0)
  const otherMove  = row.active_calories != null ? Math.max(0, row.active_calories - actSum) : null

  return (
    <tr>
      <td colSpan={NCOLS} style={s.xCell}>
        <div style={s.xWrap}>
          <div style={s.xTitle}>Activity breakdown — {fmtDate(row.date)}</div>

          {activities.length === 0 ? (
            <p style={s.xNote}>No formal exercise sessions recorded for this day.</p>
          ) : (
            <table style={s.inner}>
              <thead>
                <tr>{['Activity', 'Duration', 'Distance', 'Calories', 'Avg HR'].map(h =>
                  <th key={h} style={{ ...s.iTh, textAlign: h === 'Activity' ? 'left' : 'right' }}>{h}</th>
                )}</tr>
              </thead>
              <tbody>
                {activities.map((a, i) => (
                  <tr key={i}>
                    <td style={s.iTd}>{activityLabel(a.activity_type)}{a.name ? ` — ${a.name}` : ''}</td>
                    <td style={{ ...s.iTd, textAlign: 'right' }}>{fmtDur(a.duration_mins)}</td>
                    <td style={{ ...s.iTd, textAlign: 'right' }}>{a.distance_km ? `${a.distance_km} km` : '—'}</td>
                    <td style={{ ...s.iTd, textAlign: 'right', color: 'var(--text)' }}>{a.calories_burned?.toLocaleString() ?? '—'}</td>
                    <td style={{ ...s.iTd, textAlign: 'right' }}>{a.avg_hr ? `${a.avg_hr} bpm` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <p style={s.xNote}>
            <strong style={{ color: 'var(--text)' }}>How active calories are calculated: </strong>
            Garmin tracks all movement above your resting metabolic rate throughout the day.
            {row.active_calories != null && activities.length > 0 && (
              <> Exercise sessions account for <strong style={{ color: 'var(--text)' }}>{actSum.toLocaleString()} kcal</strong>
              {otherMove > 0
                ? <> of the {row.active_calories.toLocaleString()} kcal active total — the remaining <strong style={{ color: 'var(--text)' }}>{otherMove.toLocaleString()} kcal</strong> came from everyday walking and movement.</>
                : <> of the {row.active_calories.toLocaleString()} kcal active total.</>
              }</>
            )}
            {row.active_calories != null && activities.length === 0 && (
              <> All {row.active_calories.toLocaleString()} kcal came from everyday walking and movement — no formal sessions were logged.</>
            )}
          </p>
        </div>
      </td>
    </tr>
  )
}

export default function DailyInsights() {
  const [rows, setRows]                     = useState([])
  const [range, setRange]                   = useState(30)
  const [loading, setLoading]               = useState(false)
  const [expandedDate, setExpandedDate]     = useState(null)
  const [expandedActs, setExpandedActs]     = useState(null)

  useEffect(() => {
    setLoading(true)
    fetch(apiUrl(`/daily-table?days=${range}`))
      .then(r => r.json())
      .then(data => { setRows(data); setLoading(false) })
  }, [range])

  const handleRowClick = date => {
    if (expandedDate === date) { setExpandedDate(null); setExpandedActs(null); return }
    setExpandedDate(date)
    setExpandedActs(null)
    fetch(apiUrl(`/daily-table/activities/${date}`)).then(r => r.json()).then(setExpandedActs)
  }

  return (
    <div style={s.page}>
      <div style={s.topBar}>
        <div>
          <h2 style={s.heading}>Daily Insights</h2>
          <p style={s.sub}>Click any row to see the activity breakdown for that day</p>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {RANGES.map(r => (
            <button key={r.days} onClick={() => setRange(r.days)}
              style={{ ...s.rangeBtn, ...(range === r.days ? s.rangeActive : {}) }}>
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div style={s.scrollWrap}>
        <table style={s.table}>
          <thead>
            <tr>
              {[['Date','left'],['Steps','right'],['Sleep','right'],['Active kcal','right'],
                ['BMR kcal','right'],['Total Burned','right'],['Consumed','right'],
                ['Delta','right'],['Weight','right'],['Body Fat','right'],['Insight','left']].map(([label, align]) => (
                <th key={label} style={{ ...s.th, textAlign: align }}>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={NCOLS} style={{ ...s.td, textAlign: 'center', color: 'var(--muted)', padding: 28 }}>Loading…</td></tr>
            )}
            {!loading && rows.length === 0 && (
              <tr><td colSpan={NCOLS} style={{ ...s.td, textAlign: 'center', color: 'var(--muted)', padding: 28 }}>
                No data yet — log entries and sync Garmin to populate this view
              </td></tr>
            )}
            {rows.map((row, i) => (
              <React.Fragment key={row.date}>
                <tr onClick={() => handleRowClick(row.date)}
                  style={{ cursor: 'pointer', background: expandedDate === row.date ? 'rgba(0,212,170,0.06)' : i % 2 === 1 ? 'var(--alt-row)' : 'transparent' }}>
                  <td style={{ ...s.td, color: 'var(--text)', whiteSpace: 'nowrap' }}>
                    <span style={{ color: 'var(--muted)', marginRight: 6, fontSize: 9 }}>{expandedDate === row.date ? '▼' : '▶'}</span>
                    {fmtDate(row.date)}
                  </td>
                  <td style={s.tdR}>{row.step_count != null ? row.step_count.toLocaleString() : '—'}</td>
                  <td style={{ ...s.tdR, color: row.sleep_score != null ? sleepColor(row.sleep_score) : 'var(--muted)' }}>{row.sleep_score ?? '—'}</td>
                  <td style={s.tdR}>{row.active_calories   != null ? row.active_calories.toLocaleString()   : '—'}</td>
                  <td style={s.tdR}>{row.bmr_calories      != null ? row.bmr_calories.toLocaleString()      : '—'}</td>
                  <td style={s.tdR}>{row.total_calories    != null ? row.total_calories.toLocaleString()    : '—'}</td>
                  <td style={s.tdR}>{row.calories_consumed != null ? row.calories_consumed.toLocaleString() : '—'}</td>
                  {(() => {
                    const delta = row.calories_consumed != null && row.total_calories != null
                      ? row.calories_consumed - row.total_calories : null
                    return (
                      <td style={{ ...s.tdR, fontWeight: 500, color: delta == null ? 'var(--muted)' : delta > 0 ? '#e05555' : '#00d4aa' }}>
                        {delta == null ? '—' : `${delta > 0 ? '+' : ''}${delta.toLocaleString()}`}
                      </td>
                    )
                  })()}
                  <td style={s.tdR}>{row.weight_kg    != null ? `${row.weight_kg} kg`  : '—'}</td>
                  <td style={s.tdR}>{row.body_fat_pct != null ? `${row.body_fat_pct}%` : '—'}</td>
                  <td style={{ ...s.td, minWidth: 280, color: INSIGHT_COLOR[row.insight?.category] ?? '#6b7080', fontSize: 12, lineHeight: 1.5 }}>
                    {row.insight?.text || '—'}
                  </td>
                </tr>
                {expandedDate === row.date && <ExpandedRow row={row} activities={expandedActs} />}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const s = {
  page:       { padding: '24px 28px' },
  topBar:     { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20 },
  heading:    { fontSize: 16, fontWeight: 500, marginBottom: 4 },
  sub:        { fontSize: 11, color: 'var(--muted)' },
  rangeBtn:   { background: 'transparent', border: '0.5px solid var(--border)', color: 'var(--muted)', padding: '5px 12px', borderRadius: 6, fontSize: 12 },
  rangeActive:{ color: 'var(--accent)', borderColor: 'var(--accent)', background: 'rgba(0,212,170,0.08)' },
  scrollWrap: { overflowX: 'auto' },
  table:      { width: '100%', borderCollapse: 'collapse', minWidth: 1000 },
  th:         { fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--muted)', padding: '10px 10px 8px', whiteSpace: 'nowrap', background: 'var(--surface)', borderBottom: '0.5px solid var(--border)' },
  td:         { padding: '8px 10px', fontSize: 12, borderTop: '0.5px solid var(--border)', color: 'var(--muted)', textAlign: 'left' },
  tdR:        { padding: '8px 10px', fontSize: 12, borderTop: '0.5px solid var(--border)', color: 'var(--muted)', textAlign: 'right' },
  xCell:      { padding: 0, borderTop: 'none' },
  xWrap:      { background: 'rgba(0,212,170,0.04)', borderBottom: '0.5px solid var(--border)', padding: '14px 20px 14px 36px' },
  xTitle:     { fontSize: 12, fontWeight: 500, color: 'var(--text)', marginBottom: 10 },
  xNote:      { fontSize: 11, color: 'var(--muted)', lineHeight: 1.65, marginTop: 10 },
  inner:      { width: '100%', borderCollapse: 'collapse', marginBottom: 4 },
  iTh:        { fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--muted)', padding: '0 8px 6px' },
  iTd:        { padding: '5px 8px', fontSize: 12, borderTop: '0.5px solid var(--border)', color: 'var(--muted)' },
}
