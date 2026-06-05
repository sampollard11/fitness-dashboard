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

const MOB_LINKS = [
  ['/', 'Dashboard'],
  ['/insights', 'Insights'],
  ['/log', 'Log'],
  ['/exercise', 'Exercise'],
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

  const activeStyle = { color: 'var(--accent)' }
  const inactiveStyle = { color: 'var(--text)' }

  return (
    <>
      {/* ── Desktop & mobile top bar ── */}
      <nav style={s.nav}>
        <div className="nav-links" style={s.links}>
          {NAV_LINKS.map(([path, label]) => (
            <NavLink key={path} to={path} end={path === '/'}
              style={({ isActive }) => ({ ...s.link, ...(isActive ? activeStyle : inactiveStyle) })}>
              {label}
            </NavLink>
          ))}
          <span style={s.disabled}>Meal Planning</span>
        </div>
        <button style={s.syncBtn} onClick={handleSync} disabled={syncing}>
          {syncing ? '↻ Syncing…' : '↻ Sync Garmin'}
        </button>
      </nav>

      {/* ── Mobile bottom tab bar (hidden on desktop via CSS) ── */}
      <nav className="nav-bottom" style={s.bottom}>
        {MOB_LINKS.map(([path, label]) => (
          <NavLink key={path} to={path} end={path === '/'}
            style={({ isActive }) => ({ ...s.tab, color: isActive ? 'var(--accent)' : 'var(--muted)' })}>
            <span style={{ ...s.tabDot, background: 'currentColor', opacity: 0 }} />
            {label}
          </NavLink>
        ))}
      </nav>
    </>
  )
}

const s = {
  nav:      { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 28px', height: 52, borderBottom: '0.5px solid var(--border)', background: 'var(--surface)', position: 'sticky', top: 0, zIndex: 100 },
  links:    { display: 'flex', gap: 28, alignItems: 'center' },
  link:     { fontSize: 14, fontWeight: 400, transition: 'color 0.15s' },
  disabled: { color: 'var(--muted)', fontSize: 14, opacity: 0.5 },
  syncBtn:  { background: 'transparent', border: '0.5px solid var(--border)', color: 'var(--accent)', padding: '6px 14px', borderRadius: 6, fontSize: 13, whiteSpace: 'nowrap' },
  bottom:   {
    display: 'none', // shown by media query
    position: 'fixed', bottom: 0, left: 0, right: 0,
    height: 54,
    background: 'var(--surface)',
    borderTop: '0.5px solid var(--border)',
    justifyContent: 'space-around', alignItems: 'center',
    paddingBottom: 'env(safe-area-inset-bottom)',
    zIndex: 100,
  },
  tab:      { display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: 10, textDecoration: 'none', padding: '4px 6px', gap: 2 },
  tabDot:   { width: 4, height: 4, borderRadius: '50%' },
}
