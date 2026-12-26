import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'

export function Delta(props: {
  current: number
  previous: number
  goodWhen: 'up' | 'down'
  label: string
}) {
  const { current, previous, goodWhen, label } = props
  if (previous === 0) {
    return <span className="delta neutral">нет данных за {label}</span>
  }
  const pct = ((current - previous) / Math.abs(previous)) * 100
  if (Math.abs(pct) < 0.5) {
    return (
      <span className="delta neutral">
        <Minus size={14} /> без изменений
      </span>
    )
  }
  const up = pct > 0
  const good = (up && goodWhen === 'up') || (!up && goodWhen === 'down')
  const Icon = up ? ArrowUpRight : ArrowDownRight
  return (
    <span className={`delta ${good ? 'good' : 'bad'}`}>
      <Icon size={14} /> {up ? '+' : '−'}
      {Math.abs(pct).toFixed(0)}% к {label}
    </span>
  )
}