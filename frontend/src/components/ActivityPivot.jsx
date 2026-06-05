import { useState, useEffect } from 'react'
import { apiUrl } from '../api.js'

const MONTH_LABELS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

const fmtType = t => t.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')

export default function ActivityPivot({ years }) {
  const [year, setYear]   = useState(years[0] ?? new Date().getFullYear())
  const [data, setData]   = useState(null)

  useEffect(() => {
    fetch(apiUrl(`/performance/activity-pivot?year=${year}`)).then(r => r.json()).then(setData)
  }, [year])

  return (
    <div style={s.card}>
      <div style={s.topBar}>
        <div style={s.heading}>Activities by Month</div>
        <select style={s.select} value={year} onChange={e => setYear(Number(e.target.value))}>
          {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>

      <div style={s.scrollWrap}>
        <table style={s.table}>
          <thead>
            <tr>
              <th style={{ ...s.th, textAlign: 'left', minWidth: 140 }}>Activity</th>
              {MONTH_LABELS.map(m => <th key={m} style={s.th}>{m}</th>)}
              <th style={{ ...s.th, color: 'var(--text)' }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {(data?.rows ?? []).map((row, i) => (
              <tr key={row.type} style={{ background: i % 2 === 1 ? 'var(--alt-row)' : 'transparent' }}>
                <td style={{ ...s.td, textAlign: 'left', color: 'var(--text)' }}>{fmtType(row.type)}</td>
                {row.months.map((cnt, mi) => (
                  <td key={mi} style={{ ...s.td, color: cnt === 0 ? 'var(--border)' : 'var(--text)' }}>
                    {cnt === 0 ? '—' : cnt}
                  </td>
                ))}
                <td style={{ ...s.td, color: 'var(--accent)', fontWeight: 500 }}>{row.total}</td>
              </tr>
            ))}
            {!data?.rows?.length && (
              <tr><td colSpan={14} style={{ ...s.td, textAlign: 'center', color: 'var(--muted)', padding: 24 }}>
                No activity data for {year}
              </td></tr>
            )}
          </tbody>
          {data?.rows?.length > 0 && (
            <tfoot>
              <tr style={{ borderTop: '0.5px solid var(--border)' }}>
                <td style={{ ...s.td, textAlign: 'left', color: 'var(--muted)', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total</td>
                {(data.col_totals ?? []).map((t, i) => (
                  <td key={i} style={{ ...s.td, color: t === 0 ? 'var(--border)' : 'var(--muted)' }}>{t || '—'}</td>
                ))}
                <td style={{ ...s.td, color: 'var(--accent)', fontWeight: 600 }}>{data.grand_total}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  )
}

const s = {
  card:       { background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 10, padding: 14, marginBottom: 12 },
  topBar:     { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 14, flexWrap: 'wrap' },
  heading:    { fontSize: 13, fontWeight: 500 },
  select:     { background: 'var(--bg)', border: '0.5px solid var(--border)', borderRadius: 6, color: 'var(--text)', padding: '5px 10px', fontSize: 12 },
  scrollWrap: { overflowX: 'auto', WebkitOverflowScrolling: 'touch' },
  table:      { width: '100%', borderCollapse: 'collapse', minWidth: 700 },
  th:         { fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--muted)', padding: '0 8px 8px', textAlign: 'center', whiteSpace: 'nowrap' },
  td:         { padding: '7px 8px', fontSize: 12, borderTop: '0.5px solid var(--border)', textAlign: 'center' },
}
