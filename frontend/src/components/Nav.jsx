import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { apiUrl } from '../api.js'

const NAV_LINKS = [
  ['/', 'Dashboard'],
  ['/insights', 'Daily Insights'],
  ['/log', 'Log Today'],
  ['/exercise', 'Exercise Log'],
  ['/performance', 'Performance'],
]

export default function Nav() {
  const [syncing, setSyncing] = useState(false)

  const handleSync = async () => {
    setSyncing(true)
    try {
      await fetch(apiUrl('/sync'), { method: 'POST' })
    } finally {
      setSyncing(false)
    }
  }

  return (
    <nav style={s.nav}>
      <div style={s.links}>
        {NAV_LINKS.map(([path, label]) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            style={({ isActive }) => ({ ...s.link, color: isActive ? 'var(--accent)' : 'var(--text)' })}
          >
            {label}
          </NavLink>
        ))}
        <span style={s.disabled}>Meal Planning</span>
      </div>
      <button style={s.syncBtn} onClick={handleSync} disabled={syncing}>
        {syncing ? '↻ Syncing…' : '↻ Sync Garmin'}
      </button>
    </nav>
  )
}

const s = {
  nav:     { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 28px', height: 52, borderBottom: '0.5px solid var(--border)', background: 'var(--surface)', position: 'sticky', top: 0, zIndex: 100 },
  links:   { display: 'flex', gap: 28, alignItems: 'center' },
  link:    { fontSize: 14, fontWeight: 400, transition: 'color 0.15s' },
  disabled:{ color: 'var(--muted)', fontSize: 14, opacity: 0.5 },
  syncBtn: { background: 'transparent', border: '0.5px solid var(--border)', color: 'var(--accent)', padding: '6px 14px', borderRadius: 6, fontSize: 13 },
}
