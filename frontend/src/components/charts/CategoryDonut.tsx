import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { money } from '../../lib/format'
import type { Slice } from '../../lib/analytics'

export const PALETTE = [
  '#6366f1', '#ec4899', '#f59e0b', '#10b981',
  '#06b6d4', '#8b5cf6', '#94a3b8',
]

export function CategoryDonut({ data, colorOf, }: { data: Slice[]; colorOf?: (slice: Slice) => string }) {
  const total = data.reduce((s, x) => s + x.value, 0)
  return (
    <div className="donut">
      <div className="donut-chart">
        <ResponsiveContainer width="100%" height={220}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={62}
              outerRadius={92}
              paddingAngle={2}
              stroke="none"
              animationDuration={600}
            >
              {data.map((s, i) => (
                <Cell key={s.id} fill={colorOf?.(s) || PALETTE[i % PALETTE.length]} />
              ))}
            </Pie>
            <Tooltip
              formatter={(v) => money(Number(v ?? 0))}
              contentStyle={{
                background: '#1f2937',
                color: '#fff',
                border: 'none',
                borderRadius: 12,
              }}
              itemStyle={{ color: '#fff' }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center">
          <span>Расходы</span>
          <strong>{money(total)}</strong>
        </div>
      </div>
      <ul className="legend">
        {data.map((s, i) => (
          <li key={s.id}>
            <i style={{ background: PALETTE[i % PALETTE.length] }} />
            <span className="legend-name">{s.name}</span>
            <span className="legend-pct">
              {total ? Math.round((s.value / total) * 100) : 0}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}