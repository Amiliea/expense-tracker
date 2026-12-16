export type Summary = {
  period: { from: string | null; to: string | null }
  totals: { income: number; expense: number; balance: number; count: number }
  averageExpense: number
  largestExpense: { id: string; title: string; amount: number; date: string; category: string } | null
  byCategory: { categoryId: string; category: string; income: number; expense: number; count: number }[]
  byMonth: { month: string; income: number; expense: number }[]
}

export type Health = { status: string; service: string; time: string }