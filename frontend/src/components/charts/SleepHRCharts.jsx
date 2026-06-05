import { ResponsiveContainer, BarChart, Bar, Cell, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts'
import { fmtDate } from '../../utils.js'
const TT       = { contentStyle: { background: '#1a1d2e', border: '0.5px solid #2a2d3e', borderRadius: 8, fontSize: 12 }, itemStyle: { color: '#e8eaf0' }, labelStyle: { color: '#6b7080', marginBottom: 4 }, cursor: { stroke: '#2a2d3e' } }
const xProps   = { tick: { fill: '#6b7080', fontSize: 9 }, axisLine: { stroke: '#2a2d3e', strokeWidth: 0.5 }, tickLine: false, tickFormatter: fmtDate, interval: 'preserveStartEnd' }
const yProps   = { tick: { fill: '#6b7080', fontSize: 9 }, axisLine: false, tickLine: false, width: 40 }
const card     = { background: '#1a1d2e', border: '0.5px solid #2a2d3e', borderRadius: 10, padding: 14 }
const lbl      = { fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#6b7080', marginBottom: 10 }

const sleepColor = s => s >= 75 ? '#00d4aa' : s >= 50 ? '#e8a03a' : '#e05555'

const fmtMins = v => {
  if (!v) return ''
  const h = Math.floor(v / 60), m = v % 60
  return m ? `${h}h ${m}m` : `${h}h`
}

export function SleepChart({ data }) {
  return (
    <div style={card}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <div style={lbl}>Sleep Duration</div>
        <div style={{ display: 'flex', gap: 12 }}>
          {[['Good ≥75', '#00d4aa'], ['Ok ≥50', '#e8a03a'], ['Poor', '#e05555']].map(([t, c]) => (
            <span key={t} style={{ fontSize: 10, color: c }}>● {t}</span>
          ))}
        </div>
      </div>
      <ResponsiveContainer width="100%" height={160}>
        <BarChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <XAxis dataKey="date" {...xProps} />
          <YAxis {...yProps} tickFormatter={fmtMins} domain={[0, 'auto']} />
          <Tooltip {...TT} labelFormatter={fmtDate}
            formatter={(v, _, props) => [
              `${fmtMins(v)}${props.payload.sleep_score != null ? ` (score: ${props.payload.sleep_score})` : ''}`,
              'Sleep'
            ]} />
          <Bar dataKey="duration_mins" maxBarSize={14} radius={[2,2,0,0]}>
            {data.map(e => <Cell key={e.date} fill={sleepColor(e.sleep_score)} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export function RestingHRChart({ data }) {
  return (
    <div style={card}>
      <div style={lbl}>Resting Heart Rate</div>
      <ResponsiveContainer width="100%" height={160}>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="hrGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#ff6b9d" stopOpacity={0.18} />
              <stop offset="95%" stopColor="#ff6b9d" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="date" {...xProps} />
          <YAxis {...yProps} domain={['auto', 'auto']} />
          <Tooltip {...TT} labelFormatter={fmtDate} formatter={v => [`${v} bpm`, 'Resting HR']} />
          <Area type="monotone" dataKey="value" stroke="#ff6b9d" strokeWidth={2}
            fill="url(#hrGrad)" dot={false} connectNulls />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
