export type TxRow = {
  id: string
  title: string
  type: 'income' | 'expense'
  amount: number | string
  date: string
  category_id: string
}

export type Summary = {
  period: { from: string | null; to: string | null }
  totals: { income: number; expense: number; balance: number; count: number }
  averageExpense: number
  largestExpense: { id: string; title: string; amount: number; date: string; category: string } | null
  byCategory: { categoryId: string; category: string; income: number; expense: number; count: number }[]
  byMonth: { month: string; income: number; expense: number }[]
}

const toCents = (value: number | string) => Math.round(Number(value) * 100)
const fromCents = (cents: number) => cents / 100

export function computeSummary(
  rows: TxRow[],
  categoryNames: Map<string, string>,
  period: { from?: string; to?: string },
): Summary {
  let income = 0
  let expense = 0
  let expenseCount = 0
  let largest: TxRow | null = null

  const byCategory = new Map<string, { income: number; expense: number; count: number }>()
  const byMonth = new Map<string, { income: number; expense: number }>()

  for (const row of rows) {
    const cents = toCents(row.amount)

    const cat = byCategory.get(row.category_id) ?? { income: 0, expense: 0, count: 0 }
    const month = byMonth.get(row.date.slice(0, 7)) ?? { income: 0, expense: 0 }

    if (row.type === 'income') {
      income += cents
      cat.income += cents
      month.income += cents
    } else {
      expense += cents
      expenseCount += 1
      cat.expense += cents
      month.expense += cents
      if (!largest || cents > toCents(largest.amount)) largest = row
    }

    cat.count += 1
    byCategory.set(row.category_id, cat)
    byMonth.set(row.date.slice(0, 7), month)
  }

  const nameOf = (id: string) => categoryNames.get(id) ?? id

  return {
    period: { from: period.from ?? null, to: period.to ?? null },
    totals: {
      income: fromCents(income),
      expense: fromCents(expense),
      balance: fromCents(income - expense),
      count: rows.length,
    },
    averageExpense: expenseCount > 0 ? fromCents(Math.round(expense / expenseCount)) : 0,
    largestExpense: largest
      ? {
          id: largest.id,
          title: largest.title,
          amount: Number(largest.amount),
          date: largest.date,
          category: nameOf(largest.category_id),
        }
      : null,
    byCategory: [...byCategory.entries()]
      .map(([categoryId, v]) => ({
        categoryId,
        category: nameOf(categoryId),
        income: fromCents(v.income),
        expense: fromCents(v.expense),
        count: v.count,
      }))
      .sort((a, b) => b.expense - a.expense),
    byMonth: [...byMonth.entries()]
      .map(([month, v]) => ({ month, income: fromCents(v.income), expense: fromCents(v.expense) }))
      .sort((a, b) => a.month.localeCompare(b.month)),
  }
}