import type { Transaction } from '../types/transaction'
import type { Range } from './periods'

const cents = (n: number) => Math.round(n * 100)

export function inRange(list: Transaction[], range: Range): Transaction[] {
  return list.filter(
    (t) => (!range.from || t.date >= range.from) && (!range.to || t.date <= range.to),
  )
}

export function totals(list: Transaction[]) {
  let income = 0
  let expense = 0
  for (const t of list) {
    if (t.type === 'income') income += cents(t.amount)
    else expense += cents(t.amount)
  }
  return {
    income: income / 100,
    expense: expense / 100,
    balance: (income - expense) / 100,
    count: list.length,
  }
}

export type Slice = { id: string; name: string; value: number }

export function expensesByCategory(
  list: Transaction[],
  nameOf: (id: string) => string,
  maxSlices = 6,
): Slice[] {
  const map = new Map<string, number>()
  for (const t of list) {
    if (t.type !== 'expense') continue
    map.set(t.category, (map.get(t.category) ?? 0) + cents(t.amount))
  }
  const all = [...map.entries()]
    .map(([id, c]) => ({ id, name: nameOf(id), value: c / 100 }))
    .sort((a, b) => b.value - a.value)
  if (all.length <= maxSlices) return all
  const head = all.slice(0, maxSlices - 1)
  const rest = all.slice(maxSlices - 1).reduce((s, x) => s + cents(x.value), 0) / 100
  return [...head, { id: 'other', name: 'Остальное', value: rest }]
}

export function topExpenses(list: Transaction[], n = 5): Transaction[] {
  return list
    .filter((t) => t.type === 'expense')
    .sort((a, b) => cents(b.amount) - cents(a.amount))
    .slice(0, n)
}

export type Bucket = { label: string; income: number; expense: number }

export function timeSeries(list: Transaction[], range: Range): Bucket[] {
  const dates = list.map((t) => t.date).sort()
  const from = range.from ?? dates[0]
  const to = range.to ?? dates[dates.length - 1]
  if (!from || !to) return []

  const spanDays =
    (new Date(to).getTime() - new Date(from).getTime()) / 86_400_000 + 1
  const byDay = spanDays <= 62
  const keyOf = (iso: string) => (byDay ? iso : iso.slice(0, 7))

  const map = new Map<string, { income: number; expense: number }>()
  for (const t of list) {
    const key = keyOf(t.date)
    const b = map.get(key) ?? { income: 0, expense: 0 }
    if (t.type === 'income') b.income += cents(t.amount)
    else b.expense += cents(t.amount)
    map.set(key, b)
  }

  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, b]) => ({
      label: byDay
        ? key.slice(8) + '.' + key.slice(5, 7)
        : new Date(+key.slice(0, 4), +key.slice(5, 7) - 1, 1).toLocaleDateString(
            'ru-RU',
            { month: 'short', year: '2-digit' },
          ),
      income: b.income / 100,
      expense: b.expense / 100,
    }))
}