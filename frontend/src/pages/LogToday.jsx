import { useState, useEffect } from 'react'
import { fmtDate } from '../utils.js'
import { apiUrl }  from '../api.js'

const today = () => new Date().toISOString().slice(0, 10)
const blank = () => ({
  date: today(), weight_kg: '', body_fat_pct: '', calories_consumed: '', protein_g: '',
  notes: '', had_alcohol: false, alcohol_notes: '',
})

export default function LogToday() {
  const [form, setForm]       = useState(blank())
  const [entries, setEntries] = useState([])
  const [saving, setSaving]   = useState(false)

  const fetchEntries = async () => {
    const res  = await fetch(apiUrl('/log?days=7'))
    const data = await res.json()
    setEntries(data)
    return data
  }

  // Pre-fill the form with today's saved entry (if any) so the user can
  // add to it later in the day without losing morning data.
  const loadDateEntry = (date, allEntries) => {
    const match = allEntries.find(e => e.date === date)
    if (match) loadEntry(match)
    else setForm(f => ({ ...blank(), date }))
  }

  useEffect(() => {
    fetchEntries().then(data => loadDateEntry(today(), data))
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    // Send explicit null for blank fields so the backend COALESCE
    // preserves any existing values for that date.
    const body = {
      date:              form.date,
      weight_kg:         form.weight_kg         !== '' ? parseFloat(form.weight_kg)       : null,
      body_fat_pct:      form.body_fat_pct      !== '' ? parseFloat(form.body_fat_pct)    : null,
      calories_consumed: form.calories_consumed !== '' ? parseInt(form.calories_consumed) : null,
      protein_g:         form.protein_g         !== '' ? parseInt(form.protein_g)         : null,
      notes:             form.notes             || null,
      had_alcohol:       form.had_alcohol,
      alcohol_notes:     form.alcohol_notes     || null,
    }
    await fetch(apiUrl('/log'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    setSaving(false)
    // Reload from the DB so the form reflects exactly what was saved
    const updated = await fetchEntries()
    loadDateEntry(body.date, updated)
  }

  const loadEntry = (entry) => setForm({
    date:              entry.date,
    weight_kg:         entry.weight_kg         ?? '',
    body_fat_pct:      entry.body_fat_pct      ?? '',
    calories_consumed: entry.calories_consumed ?? '',
    protein_g:         entry.protein_g         ?? '',
    notes:             entry.notes             ?? '',
    had_alcohol:       Boolean(entry.had_alcohol),
    alcohol_notes:     entry.alcohol_notes     ?? '',
  })

  const field = (label, key, type = 'number', placeholder = '') => (
    <div style={s.fieldWrap}>
      <label style={s.label}>{label}</label>
      <input style={s.input} type={type} placeholder={placeholder}
        value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} />
    </div>
  )

  return (
    <div style={s.page}>
      <div style={s.card}>
        <h2 style={s.heading}>Log Today</h2>
        <form onSubmit={handleSubmit}>
          <div className="r-log-grid" style={s.grid}>
            {field('Date', 'date', 'date')}
            {field('Weight (kg)', 'weight_kg', 'number', '75.0')}
            {field('Body Fat %', 'body_fat_pct', 'number', '18.0')}
            {field('Calories', 'calories_consumed', 'number', '2200')}
            {field('Protein (g)', 'protein_g', 'number', '192')}
          </div>

          <div style={{ ...s.fieldWrap, marginTop: 12 }}>
            <label style={s.label}>Notes</label>
            <textarea style={{ ...s.input, resize: 'vertical', height: 68 }}
              placeholder="Optional notes…"
              value={form.notes}
              onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
          </div>

          {/* Alcohol row */}
          <div style={s.alcoholRow}>
            <label style={s.checkLabel}>
              <input type="checkbox" style={{ accentColor: 'var(--accent)' }}
                checked={form.had_alcohol}
                onChange={e => setForm(f => ({ ...f, had_alcohol: e.target.checked, alcohol_notes: e.target.checked ? f.alcohol_notes : '' }))} />
              Had alcohol today
            </label>
            {form.had_alcohol && (
              <input style={{ ...s.input, flex: 1 }} type="text"
                placeholder="Optional note (e.g. 2 glasses wine)"
                value={form.alcohol_notes}
                onChange={e => setForm(f => ({ ...f, alcohol_notes: e.target.value }))} />
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
            <button style={s.btn} type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save Entry'}
            </button>
          </div>
        </form>
      </div>

      <div style={s.card}>
        <div style={s.label}>Recent Entries</div>
        <table style={s.table}>
          <thead>
            <tr>{['Date', 'Weight', 'Body Fat', 'Calories', 'Protein', 'Notes'].map(h =>
              <th key={h} style={s.th}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {entries.length === 0 && (
              <tr><td colSpan={6} style={{ ...s.td, textAlign: 'center', color: 'var(--muted)', padding: 20 }}>No entries yet</td></tr>
            )}
            {entries.map((e, i) => (
              <tr key={e.date} style={{ ...s.tr, background: i % 2 === 1 ? 'var(--alt-row)' : 'transparent' }} onClick={() => loadEntry(e)}>
                <td style={s.td}>{fmtDate(e.date)}</td>
                <td style={s.td}>{e.weight_kg ?? '—'}</td>
                <td style={s.td}>{e.body_fat_pct != null ? `${e.body_fat_pct}%` : '—'}</td>
                <td style={s.td}>{e.calories_consumed ?? '—'}</td>
                <td style={s.td}>{e.protein_g != null ? `${e.protein_g}g` : '—'}</td>
                <td style={{ ...s.td, color: 'var(--muted)' }}>
                  {e.had_alcohol ? <span style={s.alcoholBadge}>{e.alcohol_notes || 'alcohol'}</span> : null}
                  {e.notes && e.had_alcohol ? ' · ' : null}
                  {e.notes || ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {entries.length > 0 && <p style={{ fontSize: 11, color: 'var(--muted)', marginTop: 8 }}>Click a row to edit it</p>}
      </div>
    </div>
  )
}

const s = {
  page:         { padding: '24px 28px', maxWidth: 900 },
  card:         { background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 10, padding: 14, marginBottom: 20 },
  heading:      { fontSize: 16, fontWeight: 500, marginBottom: 16 },
  grid:         { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12 },
  fieldWrap:    { display: 'flex', flexDirection: 'column', gap: 4 },
  label:        { fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--muted)', marginBottom: 10 },
  input:        { background: 'var(--bg)', border: '0.5px solid var(--border)', borderRadius: 6, padding: '8px 10px', color: 'var(--text)', fontSize: 14, width: '100%' },
  alcoholRow:   { display: 'flex', alignItems: 'center', gap: 12, marginTop: 12 },
  checkLabel:   { display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text)', cursor: 'pointer', whiteSpace: 'nowrap' },
  alcoholBadge: { background: 'rgba(232,160,58,0.15)', color: 'var(--amber)', padding: '1px 6px', borderRadius: 4, fontSize: 11 },
  btn:          { background: 'transparent', border: '0.5px solid var(--accent)', color: 'var(--accent)', borderRadius: 6, padding: '8px 20px', fontSize: 13 },
  table:        { width: '100%', borderCollapse: 'collapse', marginTop: 12 },
  th:           { textAlign: 'left', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--muted)', padding: '0 8px 8px' },
  tr:           { cursor: 'pointer' },
  td:           { padding: 8, fontSize: 13, borderTop: '0.5px solid var(--border)' },
}
