import { useState, useEffect } from 'react'
import { fmtDate, activityLabel } from '../utils.js'
import { apiUrl }                 from '../api.js'

const COLS = [
  { key: 'date',            label: 'Date'     },
  { key: 'activity_type',   label: 'Type'     },
  { key: 'name',            label: 'Name'     },
  { key: 'duration_mins',   label: 'Duration' },
  { key: 'distance_km',     label: 'Distance' },
  { key: 'calories_burned', label: 'Calories' },
  { key: 'avg_hr',          label: 'Avg HR'   },
]

const fmtDur  = m => { if (!m) return '—'; const h = Math.floor(m / 60), min = Math.round(m % 60); return h ? `${h}h ${min}m` : `${min}m` }
const fmtDist = km => km ? `${km.toFixed(2)} km` : '—'

export default function ExerciseLog() {
  const [data, setData]   = useState({ activities: [], total: 0, pages: 1 })
  const [page, setPage]   = useState(1)
  const [sort, setSort]   = useState('date')
  const [order, setOrder] = useState('desc')
  const [filter, setFilter] = useState('')
  const [types, setTypes]   = useState([])

  useEffect(() => {
    fetch(apiUrl('/activities/types')).then(r => r.json()).then(setTypes)
  }, [])

  useEffect(() => {
    const p = new URLSearchParams({ page, sort, order, page_size: 20 })
    if (filter) p.set('type', filter)
    fetch(apiUrl(`/activities?${p}`)).then(r => r.json()).then(setData)
  }, [page, sort, order, filter])

  const toggleSort = col => {
    if (col === sort) setOrder(o => o === 'desc' ? 'asc' : 'desc')
    else { setSort(col); setOrder('desc') }
    setPage(1)
  }

  const sortIcon = col => col !== sort ? '' : order === 'desc' ? ' ↓' : ' ↑'

  return (
    <div style={s.page}>
      <div style={s.topBar}>
        <h2 style={s.heading}>Exercise Log</h2>
        <select style={s.select} value={filter}
          onChange={e => { setFilter(e.target.value); setPage(1) }}>
          <option value="">All activities</option>
          {types.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      <div style={s.card}>
        <table style={s.table}>
          <thead>
            <tr style={{ borderBottom: '0.5px solid var(--border)' }}>
              {COLS.map(c => (
                <th key={c.key} style={s.th} onClick={() => toggleSort(c.key)}>
                  {c.label}{sortIcon(c.key)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.activities.length === 0 && (
              <tr><td colSpan={7} style={{ ...s.td, textAlign: 'center', color: 'var(--muted)', padding: 32 }}>
                No activities yet — sync Garmin to populate
              </td></tr>
            )}
            {data.activities.map((a, i) => (
              <tr key={a.id} style={{ background: i % 2 === 1 ? 'var(--alt-row)' : 'transparent' }}>
                <td style={s.td}>{fmtDate(a.date)}</td>
                <td style={s.td}>
                  {a.activity_type
                    ? <span style={s.badge}>{activityLabel(a.activity_type)}</span>
                    : '—'}
                </td>
                <td style={{ ...s.td, color: 'var(--text)' }}>{a.name || '—'}</td>
                <td style={s.td}>{fmtDur(a.duration_mins)}</td>
                <td style={s.td}>{fmtDist(a.distance_km)}</td>
                <td style={s.td}>{a.calories_burned ?? '—'}</td>
                <td style={s.td}>{a.avg_hr ? `${a.avg_hr} bpm` : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={s.pager}>
          <button style={s.pageBtn} onClick={() => setPage(p => p - 1)} disabled={page <= 1}>← Prev</button>
          <span style={s.pageInfo}>Page {page} of {data.pages} · {data.total.toLocaleString()} activities</span>
          <button style={s.pageBtn} onClick={() => setPage(p => p + 1)} disabled={page >= data.pages}>Next →</button>
        </div>
      </div>
    </div>
  )
}

const s = {
  page:     { padding: '24px 28px' },
  topBar:   { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  heading:  { fontSize: 16, fontWeight: 500 },
  select:   { background: 'var(--bg)', border: '0.5px solid var(--border)', borderRadius: 6, color: 'var(--text)', padding: '6px 10px', fontSize: 13 },
  card:     { background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 10, overflow: 'hidden' },
  table:    { width: '100%', borderCollapse: 'collapse' },
  th:       { textAlign: 'left', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--muted)', padding: '10px 12px', cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap' },
  td:       { padding: '9px 12px', fontSize: 13, borderTop: '0.5px solid var(--border)', color: 'var(--muted)' },
  badge:    { background: 'rgba(91,110,232,0.15)', color: 'var(--indigo)', padding: '2px 8px', borderRadius: 4, fontSize: 11 },
  pager:    { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', borderTop: '0.5px solid var(--border)' },
  pageBtn:  { background: 'transparent', border: '0.5px solid var(--border)', color: 'var(--text)', padding: '5px 12px', borderRadius: 6, fontSize: 12 },
  pageInfo: { fontSize: 12, color: 'var(--muted)' },
}
