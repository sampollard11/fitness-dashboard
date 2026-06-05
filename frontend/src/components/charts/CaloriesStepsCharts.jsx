import { ResponsiveContainer, ComposedChart, BarChart, Bar, Cell, ReferenceLine, XAxis, YAxis, Tooltip } from 'recharts'
import { fmtDate } from '../../utils.js'

const TT     = { contentStyle: { background: '#1a1d2e', border: '0.5px solid #2a2d3e', borderRadius: 8, fontSize: 12 }, itemStyle: { color: '#e8eaf0' }, labelStyle: { color: '#6b7080', marginBottom: 4 }, cursor: { stroke: '#2a2d3e' } }
const xProps = { tick: { fill: '#6b7080', fontSize: 9 }, axisLine: { stroke: '#2a2d3e', strokeWidth: 0.5 }, tickLine: false, tickFormatter: fmtDate, interval: 'preserveStartEnd' }
const yProps = { tick: { fill: '#6b7080', fontSize: 9 }, axisLine: false, tickLine: false, width: 40 }
const card   = { background: '#1a1d2e', border: '0.5px solid #2a2d3e', borderRadius: 10, padding: 14 }
const lbl    = { fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#6b7080', marginBottom: 10 }

const STEPS_GOAL = 12000

function CaloriesTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const consumed = payload.find(p => p.dataKey === 'consumed')?.value
  const burned   = payload.find(p => p.dataKey === 'burned')?.value
  const net = consumed != null && burned != null ? consumed - burned : null
  return (
    <div style={{ background: '#1a1d2e', border: '0.5px solid #2a2d3e', borderRadius: 8, padding: '8px 12px', fontSize: 12, color: '#e8eaf0' }}>
      <div style={{ color: '#6b7080', marginBottom: 6, fontSize: 11 }}>{fmtDate(label)}</div>
      {consumed != null && <div>Consumed: {consumed.toLocaleString()} kcal</div>}
      {burned   != null && <div>Burned:   {burned.toLocaleString()} kcal</div>}
      {net != null && (
        <div style={{ marginTop: 6, fontWeight: 500, color: net > 0 ? '#e05555' : '#00d4aa' }}>
          {net > 0
            ? `▲ Surplus  +${net.toLocaleString()} kcal`
            : `▼ Deficit  ${net.toLocaleString()} kcal`}
        </div>
      )}
      {consumed == null && burned != null && (
        <div style={{ color: '#6b7080', fontSize: 11, marginTop: 4 }}>No calories logged this day</div>
      )}
    </div>
  )
}

export function CaloriesChart({ data }) {
  return (
    <div style={card}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 10 }}>
        <div style={lbl}>Calories</div>
        <span style={{ fontSize: 11, color: '#00d4aa' }}>▬ Consumed</span>
        <span style={{ fontSize: 11, color: '#e05555', opacity: 0.75 }}>▬ Total burned</span>
      </div>
      <ResponsiveContainer width="100%" height={180}>
        <ComposedChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }} barGap={2} barCategoryGap="25%">
          <XAxis dataKey="date" {...xProps} />
          <YAxis {...yProps} />
          <Tooltip content={<CaloriesTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
          <Bar dataKey="consumed" name="Consumed"     fill="#00d4aa" fillOpacity={0.85} radius={[2,2,0,0]} maxBarSize={10} />
          <Bar dataKey="burned"   name="Total burned" fill="#e05555" fillOpacity={0.45} radius={[2,2,0,0]} maxBarSize={10} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

export function NetCaloriesChart({ data }) {
  const netDays = data.filter(d => d.net != null)
  const avgNet  = netDays.length
    ? Math.round(netDays.reduce((s, d) => s + d.net, 0) / netDays.length)
    : null

  return (
    <div style={card}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <div style={lbl}>Net Calories</div>
        {avgNet != null && (
          <span style={{ fontSize: 12, fontWeight: 500, color: avgNet > 0 ? '#e05555' : '#00d4aa' }}>
            Avg {avgNet > 0 ? `+${avgNet.toLocaleString()}` : avgNet.toLocaleString()} kcal/day
          </span>
        )}
      </div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 8 }}>
        <span style={{ fontSize: 11, color: '#00d4aa' }}>▬ Deficit</span>
        <span style={{ fontSize: 11, color: '#e05555' }}>▬ Surplus</span>
      </div>
      <ResponsiveContainer width="100%" height={155}>
        <BarChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }} barCategoryGap="25%">
          <XAxis dataKey="date" {...xProps} />
          <YAxis {...yProps} domain={['auto', 'auto']} />
          <ReferenceLine y={0} stroke="#2a2d3e" strokeWidth={1} />
          <Tooltip {...TT} labelFormatter={fmtDate}
            formatter={v => [`${v > 0 ? '+' : ''}${v?.toLocaleString()} kcal`, 'Net']} />
          <Bar dataKey="net" maxBarSize={14} radius={[2,2,0,0]}>
            {data.map(entry => (
              <Cell key={entry.date}
                fill={entry.net == null ? 'transparent' : entry.net > 0 ? '#e05555' : '#00d4aa'}
                fillOpacity={entry.net == null ? 0 : 0.85} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export function StepsChart({ data }) {
  const fmtK = v => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v
  return (
    <div style={card}>
      <div style={lbl}>Daily Steps</div>
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={data} margin={{ top: 8, right: 40, left: 0, bottom: 0 }}>
          <XAxis dataKey="date" {...xProps} />
          <YAxis {...yProps} tickFormatter={fmtK} />
          <ReferenceLine
            y={STEPS_GOAL}
            stroke="#6b7080"
            strokeDasharray="4 3"
            strokeWidth={0.8}
            label={{ value: '12k goal', position: 'insideTopRight', fill: '#6b7080', fontSize: 9 }}
          />
          <Tooltip {...TT} labelFormatter={fmtDate} formatter={v => [v.toLocaleString(), 'Steps']} />
          <Bar dataKey="value" name="Steps" radius={[2,2,0,0]} maxBarSize={14}>
            {data.map(entry => (
              <Cell key={entry.date} fill={entry.value >= STEPS_GOAL ? '#00d4aa' : '#e05555'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
