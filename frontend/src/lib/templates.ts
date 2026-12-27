import type { Transaction } from '../types/transaction'

export type Template = {
  key: string
  title: string
  description: string
  type: Transaction['type']
  amount: number
  category: string
  account: string | null
  count: number
}

export function computeTemplates(transactions: Transaction[], limit = 6): Template[] {
  const map = new Map<string, Template & { last: string }>()

  for (const t of transactions) {
    const key = [t.type, t.title.trim().toLowerCase(), t.category].join('|')
    const existing = map.get(key)
    if (existing) {
      existing.count += 1
      continue
    }
    map.set(key, {
      key,
      title: t.title,
      description: t.description,
      type: t.type,
      amount: t.amount,
      category: t.category,
      account: t.account,
      count: 1,
      last: t.date,
    })
  }

  return [...map.values()]
    .sort((a, b) => b.count - a.count || b.last.localeCompare(a.last))
    .slice(0, limit)
    .map(({ last: _last, ...rest }) => rest)
}