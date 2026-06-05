import { useState, useEffect } from 'react'
import { fmtDate } from '../utils.js'
import { apiUrl }  from '../api.js'

const TAG_COLOR = {
  'Bug':          '#e05555',
  'Feature idea': '#00d4aa',
  'Design':       '#5b6ee8',
  'Data':         '#e8a03a',
  'Other':        '#6b7080',
}
const TAG_BG = {
  'Bug':          'rgba(224,85,85,0.12)',
  'Feature idea': 'rgba(0,212,170,0.12)',
  'Design':       'rgba(91,110,232,0.12)',
  'Data':         'rgba(232,160,58,0.12)',
  'Other':        'rgba(107,112,128,0.12)',
}

export default function IdeasLog() {
  const [entries, setEntries] = useState([])

  const load = () => fetch(apiUrl('/feedback')).then(r => r.json()).then(setEntries)

  useEffect(() => { load() }, [])

  const handleDelete = async (id) => {
    await fetch(apiUrl(`/feedback/${id}`), { method: 'DELETE' })
    load()
  }

  return (
    <div style={s.page}>
      <h2 style={s.heading}>Ideas & Feedback</h2>

      {entries.length === 0 && (
        <p style={s.empty}>No entries yet — use the feedback button to add ideas.</p>
      )}

      <div style={s.list}>
        {entries.map(e => {
          const color = TAG_COLOR[e.tag] ?? TAG_COLOR['Other']
          const bg    = TAG_BG[e.tag]    ?? TAG_BG['Other']
          return (
            <div key={e.id} style={s.row}>
              <div style={s.rowTop}>
                <span style={{ ...s.badge, color, background: bg }}>
                  {e.tag || 'Other'}
                </span>
                <span style={s.date}>{fmtDate(e.date)}</span>
                <button style={s.deleteBtn} onClick={() => handleDelete(e.id)} title="Delete entry">
                  ✕
                </button>
              </div>
              <p style={s.note}>{e.note}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}

const s = {
  page:      { padding: '24px 28px', maxWidth: 780 },
  heading:   { fontSize: 16, fontWeight: 500, marginBottom: 20 },
  empty:     { color: 'var(--muted)', fontSize: 13 },
  list:      { display: 'flex', flexDirection: 'column', gap: 10 },
  row:       { background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 10, padding: 14 },
  rowTop:    { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 },
  badge:     { fontSize: 11, fontWeight: 500, padding: '2px 8px', borderRadius: 4 },
  date:      { fontSize: 11, color: 'var(--muted)', flex: 1 },
  note:      { fontSize: 13, color: 'var(--text)', lineHeight: 1.6, margin: 0 },
  deleteBtn: { background: 'transparent', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: 13, padding: '2px 6px', borderRadius: 4, lineHeight: 1 },
}
