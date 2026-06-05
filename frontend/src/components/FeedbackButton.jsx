import { useState } from 'react'
import { Link } from 'react-router-dom'
import { apiUrl } from '../api.js'

const TAGS = ['Bug', 'Feature idea', 'Design', 'Data', 'Other']

function PencilIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
    </svg>
  )
}

export default function FeedbackButton() {
  const [open, setOpen]     = useState(false)
  const [note, setNote]     = useState('')
  const [tag, setTag]       = useState('Feature idea')
  const [saving, setSaving] = useState(false)
  const [hovered, setHover] = useState(false)

  const submit = async () => {
    if (!note.trim()) return
    setSaving(true)
    await fetch(apiUrl('/feedback'), {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ note, tag }),
    })
    setSaving(false)
    setNote('')
    setTag('Feature idea')
    setOpen(false)
  }

  return (
    <>
      <button
        style={{ ...s.fab, ...(hovered ? s.fabHover : {}) }}
        onClick={() => setOpen(true)}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        title="Ideas & feedback"
      >
        <PencilIcon />
      </button>

      {open && (
        <div style={s.backdrop} onClick={() => setOpen(false)}>
          <div style={s.modal} onClick={e => e.stopPropagation()}>

            <div style={s.modalTop}>
              <span style={s.title}>Ideas & feedback</span>
              <button style={s.closeBtn} onClick={() => setOpen(false)}>✕</button>
            </div>

            <textarea
              autoFocus
              style={s.textarea}
              rows={4}
              placeholder="Note an idea, bug, or update..."
              value={note}
              onChange={e => setNote(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && e.metaKey && submit()}
            />

            <div style={s.footer}>
              <select style={s.tagSelect} value={tag} onChange={e => setTag(e.target.value)}>
                {TAGS.map(t => <option key={t}>{t}</option>)}
              </select>
              <Link to="/ideas" style={s.viewAll} onClick={() => setOpen(false)}>
                View all ideas →
              </Link>
              <button style={s.submitBtn} onClick={submit} disabled={saving || !note.trim()}>
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  )
}

const s = {
  fab:       { position: 'fixed', bottom: 20, right: 20, width: 48, height: 48, borderRadius: '50%', background: '#1a1d2e', border: '0.5px solid #2a2d3e', color: '#6b7080', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 150, transition: 'color 0.15s, border-color 0.15s' },
  fabHover:  { color: '#00d4aa', borderColor: '#00d4aa' },
  backdrop:  { position: 'fixed', inset: 0, background: 'rgba(15,17,23,0.80)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  modal:     { background: '#1a1d2e', border: '0.5px solid #2a2d3e', borderRadius: 12, padding: 20, width: '90%', maxWidth: 480 },
  modalTop:  { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  title:     { fontSize: 15, fontWeight: 500, color: '#e8eaf0' },
  closeBtn:  { background: 'transparent', border: 'none', color: '#6b7080', fontSize: 16, cursor: 'pointer', lineHeight: 1 },
  textarea:  { width: '100%', background: '#0f1117', border: '0.5px solid #2a2d3e', borderRadius: 8, padding: '10px 12px', color: '#e8eaf0', fontSize: 14, resize: 'vertical', minHeight: 96, fontFamily: 'inherit' },
  footer:    { display: 'flex', alignItems: 'center', gap: 10, marginTop: 12 },
  tagSelect: { background: '#0f1117', border: '0.5px solid #2a2d3e', borderRadius: 6, color: '#e8eaf0', padding: '6px 10px', fontSize: 13, fontFamily: 'inherit' },
  viewAll:   { flex: 1, fontSize: 12, color: '#6b7080', textAlign: 'right' },
  submitBtn: { background: 'transparent', border: '0.5px solid #00d4aa', color: '#00d4aa', borderRadius: 6, padding: '7px 18px', fontSize: 13, fontFamily: 'inherit' },
}
