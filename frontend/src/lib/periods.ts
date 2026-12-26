export type PresetId = 'month' | 'prev-month' | '30d' | 'year' | 'all' | 'custom'
export type Range = { from: string | null; to: string | null }

export const PRESETS: { id: PresetId; label: string }[] = [
  { id: 'month', label: 'Этот месяц' },
  { id: 'prev-month', label: 'Прошлый месяц' },
  { id: '30d', label: '30 дней' },
  { id: 'year', label: 'Год' },
  { id: 'all', label: 'Всё время' },
  { id: 'custom', label: 'Свой период' },
]

const pad = (n: number) => String(n).padStart(2, '0')

export function toISO(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function parse(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function presetRange(id: PresetId, now = new Date()): Range {
  const y = now.getFullYear()
  const m = now.getMonth()
  switch (id) {
    case 'month':
      return { from: toISO(new Date(y, m, 1)), to: toISO(new Date(y, m + 1, 0)) }
    case 'prev-month':
      return { from: toISO(new Date(y, m - 1, 1)), to: toISO(new Date(y, m, 0)) }
    case '30d': {
      const start = new Date(now)
      start.setDate(start.getDate() - 29)
      return { from: toISO(start), to: toISO(now) }
    }
    case 'year':
      return { from: `${y}-01-01`, to: `${y}-12-31` }
    default:
      return { from: null, to: null }
  }
}

export function previousRange(range: Range): { range: Range; label: string } | null {
  if (!range.from || !range.to) return null
  const from = parse(range.from)
  const to = parse(range.to)

  const isWholeMonth =
    from.getDate() === 1 &&
    to.getFullYear() === from.getFullYear() &&
    to.getMonth() === from.getMonth() &&
    to.getDate() === new Date(to.getFullYear(), to.getMonth() + 1, 0).getDate()
  if (isWholeMonth) {
    const y = from.getFullYear()
    const m = from.getMonth()
    return {
      range: {
        from: toISO(new Date(y, m - 1, 1)),
        to: toISO(new Date(y, m, 0)),
      },
      label: 'прошлым месяцем',
    }
  }

  const isWholeYear =
    from.getMonth() === 0 &&
    from.getDate() === 1 &&
    to.getMonth() === 11 &&
    to.getDate() === 31 &&
    from.getFullYear() === to.getFullYear()
  if (isWholeYear) {
    const y = from.getFullYear() - 1
    return { range: { from: `${y}-01-01`, to: `${y}-12-31` }, label: 'прошлым годом' }
  }

  const days = Math.round((to.getTime() - from.getTime()) / 86_400_000) + 1
  const prevTo = new Date(from)
  prevTo.setDate(prevTo.getDate() - 1)
  const prevFrom = new Date(prevTo)
  prevFrom.setDate(prevFrom.getDate() - (days - 1))
  return {
    range: { from: toISO(prevFrom), to: toISO(prevTo) },
    label: 'предыдущим периодом',
  }
}