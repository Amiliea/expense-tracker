import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { money } from '../../lib/format'
import type { Bucket } from '../../lib/analytics'

export function FlowBars({ data }: { data: Bucket[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 4, left: -12, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.1} />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tick={{ fill: 'currentColor', fontSize: 12, opacity: 0.65 }}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={56}
          tick={{ fill: 'currentColor', fontSize: 12, opacity: 0.65 }}
        />
        <Tooltip
          cursor={{ fill: 'currentColor', fillOpacity: 0.06 }}
          formatter={(v, name) => [money(Number(v ?? 0)), name]}
          contentStyle={{
            background: '#1f2937',
            color: '#fff',
            border: 'none',
            borderRadius: 12,
          }}
          itemStyle={{ color: '#fff' }}
          labelStyle={{ color: '#cbd5e1' }}
        />
        <Bar dataKey="income" name="Доходы" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={28} />
        <Bar dataKey="expense" name="Расходы" fill="#f43f5e" radius={[6, 6, 0, 0]} maxBarSize={28} />
      </BarChart>
    </ResponsiveContainer>
  )
}