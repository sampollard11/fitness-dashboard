import { useState, useEffect } from 'react'
import { apiUrl } from '../api.js'

export default function RunningMonthly({ years }) {
  const [year, setYear] = useState(years[0] ?? new Date().getFullYear())
  const [data, setData] = useState(null)

  useEffect(() => {
    fetch(apiUrl(`/performance/running-monthly?year=${year}`)).then(r => r.json()).then(setData)
  }, [year])

  const hasData = data?.months?.some(m => m.runs > 0)

  return (
    <div style={s.card}>
      <div style={s.topBar}>
        <div style={s.heading}>Running Distance — Month by Month</div>
        <select style={s.select} value={year} onChange={e => setYear(Number(e.target.value))}>
          {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>

      <div style={s.scrollWrap}><table style={s.table}>
        <thead>
          <tr>
            {['Month', 'Distance (km)', 'Distance (mi)', 'Runs'].map(h => (
              <th key={h} style={{ ...s.th, textAlign: h === 'Month' ? 'left' : 'right' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {!hasData && (
            <tr><td colSpan={4} style={{ ...s.td, textAlign: 'center', color: 'var(--muted)', padding: 24 }}>
              No running data for {year}
            </td></tr>
          )}
          {(data?.months ?? []).map((m, i) => (
            <tr key={m.month} style={{
              background: i % 2 === 1 ? 'var(--alt-row)' : 'transparent',
              opacity:    m.future ? 0.35 : 1,
            }}>
              <td style={{ ...s.td, textAlign: 'left', color: m.future ? 'var(--muted)' : 'var(--text)' }}>
                {m.month}{m.future ? <span style={s.futurePill}>upcoming</span> : null}
              </td>
              <td style={{ ...s.td, color: m.km > 0 ? 'var(--text)' : 'var(--border)' }}>
                {m.km > 0 ? m.km.toLocaleString() : '—'}
              </td>
              <td style={{ ...s.td, color: m.miles > 0 ? 'var(--muted)' : 'var(--border)' }}>
                {m.miles > 0 ? m.miles.toLocaleString() : '—'}
              </td>
              <td style={{ ...s.td, color: m.runs > 0 ? 'var(--text)' : 'var(--border)' }}>
                {m.runs > 0 ? m.runs : '—'}
              </td>
            </tr>
          ))}
        </tbody>
        {hasData && (
          <tfoot>
            <tr style={s.footerRow}>
              <td style={{ ...s.td, textAlign: 'left', color: 'var(--accent)', fontWeight: 500 }}>Total</td>
              <td style={{ ...s.td, color: 'var(--accent)', fontWeight: 500 }}>{data.total_km?.toLocaleString()} km</td>
              <td style={{ ...s.td, color: 'var(--muted)' }}>{data.total_miles?.toLocaleString()} mi</td>
              <td style={s.td}></td>
            </tr>
            <tr>
              <td style={{ ...s.td, textAlign: 'left', color: 'var(--muted)' }}>
                Avg / month
                <span style={s.avgNote}>{data.avg_n < 12 ? ` (${data.avg_n} months)` : ''}</span>
              </td>
              <td style={{ ...s.td, color: 'var(--text)' }}>{data.avg_km?.toLocaleString()} km</td>
              <td style={{ ...s.td, color: 'var(--muted)' }}>{data.avg_miles?.toLocaleString()} mi</td>
              <td style={s.td}></td>
            </tr>
          </tfoot>
        )}
      </table></div>
    </div>
  )
}

const s = {
  card:       { background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 10, padding: 14, marginBottom: 12 },
  topBar:     { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 14, flexWrap: 'wrap' },
  heading:    { fontSize: 13, fontWeight: 500, minWidth: 0 },
  select:     { background: 'var(--bg)', border: '0.5px solid var(--border)', borderRadius: 6, color: 'var(--text)', padding: '5px 10px', fontSize: 12, flexShrink: 0 },
  scrollWrap: { overflowX: 'auto', WebkitOverflowScrolling: 'touch' },
  table:      { width: '100%', borderCollapse: 'collapse', minWidth: 320 },
  th:         { fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--muted)', padding: '0 10px 8px', whiteSpace: 'nowrap' },
  td:         { padding: '8px 10px', fontSize: 13, borderTop: '0.5px solid var(--border)', textAlign: 'right' },
  footerRow:  { borderTop: '1px solid var(--border)' },
  futurePill: { marginLeft: 8, fontSize: 9, color: 'var(--muted)', background: 'var(--border)', padding: '1px 5px', borderRadius: 3, textTransform: 'uppercase', letterSpacing: '0.3px' },
  avgNote:    { fontSize: 10, color: 'var(--muted)' },
}
