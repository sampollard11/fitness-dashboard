export default function StatCard({ label, value, trend = null, trendUpGood = false, note = null }) {
  let trendColor = 'var(--muted)'
  let arrow = ''

  if (trend !== null && trend !== 0) {
    const up = trend > 0
    trendColor = (up === trendUpGood) ? 'var(--accent)' : 'var(--red)'
    arrow = up ? '↑' : '↓'
  }

  const fmt = v => Math.abs(v) >= 100
    ? Math.round(Math.abs(v)).toLocaleString()
    : Math.abs(v).toFixed(1)

  return (
    <div style={s.card}>
      <div style={s.label}>{label}</div>
      <div style={s.value}>{value ?? '—'}</div>
      {trend !== null && (
        <div style={{ ...s.trend, color: trendColor }}>
          {arrow} {fmt(trend)} vs prev 7d
        </div>
      )}
      {note && <div style={s.note}>{note}</div>}
    </div>
  )
}

const s = {
  card:  { background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 10, padding: 14 },
  label: { fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--muted)', marginBottom: 8 },
  value: { fontSize: 22, fontWeight: 500, color: 'var(--text)' },
  trend: { fontSize: 11, marginTop: 6 },
  note:  { fontSize: 10, color: 'var(--muted)', marginTop: 4 },
}
