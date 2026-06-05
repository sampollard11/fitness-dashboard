import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts'
import { fmtDate } from '../../utils.js'
const TT       = { contentStyle: { background: '#1a1d2e', border: '0.5px solid #2a2d3e', borderRadius: 8, fontSize: 12 }, itemStyle: { color: '#e8eaf0' }, labelStyle: { color: '#6b7080', marginBottom: 4 }, cursor: { stroke: '#2a2d3e' } }
const xProps   = { tick: { fill: '#6b7080', fontSize: 9 }, axisLine: { stroke: '#2a2d3e', strokeWidth: 0.5 }, tickLine: false, tickFormatter: fmtDate, interval: 'preserveStartEnd' }
const yProps   = { tick: { fill: '#6b7080', fontSize: 9 }, axisLine: false, tickLine: false, width: 40, domain: ['auto', 'auto'] }
const cardBase = { background: '#1a1d2e', border: '0.5px solid #2a2d3e', borderRadius: 10, padding: 14 }
const lbl      = { fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#6b7080', marginBottom: 10 }

function AreaCard({ title, data, gradId, unit }) {
  return (
    <div style={cardBase}>
      <div style={lbl}>{title}</div>
      <ResponsiveContainer width="100%" height={180}>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#00d4aa" stopOpacity={0.18} />
              <stop offset="95%" stopColor="#00d4aa" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="date" {...xProps} />
          <YAxis {...yProps} tickFormatter={v => `${v}${unit}`} />
          <Tooltip {...TT} formatter={v => [`${v}${unit}`, title]} labelFormatter={fmtDate} />
          <Area type="monotone" dataKey="value" stroke="#00d4aa" strokeWidth={2}
            fill={`url(#${gradId})`} dot={false} connectNulls />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export const WeightChart  = ({ data }) => <AreaCard title="Body Weight" data={data} gradId="wGrad" unit=" kg" />
export const BodyFatChart = ({ data }) => <AreaCard title="Body Fat %"  data={data} gradId="bfGrad" unit="%" />
