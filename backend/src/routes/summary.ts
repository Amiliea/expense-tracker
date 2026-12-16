import { Router } from 'express'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { AuthContext } from '../middleware/auth'
import { asyncHandler, HttpError } from '../middleware/errors'
import { computeSummary } from '../services/summary'
import type { TxRow } from '../services/summary'

export const summaryRouter = Router()

const PAGE_SIZE = 1000

function parseDate(name: string, value: unknown): string | undefined {
  if (value === undefined || value === '') return undefined
  const invalid = new HttpError(
    400,
    'INVALID_QUERY',
    `Параметр ${name} должен быть существующей датой в формате ГГГГ-ММ-ДД.`,
  )
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw invalid

  const [y, m, d] = value.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  if (date.toISOString().slice(0, 10) !== value) throw invalid
  return value
}

async function loadTransactions(client: SupabaseClient, from?: string, to?: string): Promise<TxRow[]> {
  const rows: TxRow[] = []
  for (let offset = 0; ; offset += PAGE_SIZE) {
    let query = client
      .from('transactions')
      .select('id, title, type, amount, date, category_id')
      .order('date', { ascending: false })
      .order('id')
      .range(offset, offset + PAGE_SIZE - 1)
    if (from) query = query.gte('date', from)
    if (to) query = query.lte('date', to)

    const { data, error } = await query
    if (error) throw new HttpError(502, 'DATABASE_ERROR', `Не удалось прочитать операции: ${error.message}`)

    const page = (data ?? []) as TxRow[]
    rows.push(...page)
    if (page.length < PAGE_SIZE) return rows
  }
}

summaryRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const from = parseDate('from', req.query.from)
    const to = parseDate('to', req.query.to)
    if (from && to && from > to) {
      throw new HttpError(400, 'INVALID_QUERY', 'Дата from не может быть позже даты to.')
    }

    const { client } = res.locals.auth as AuthContext

    const { data: categories, error } = await client.from('categories').select('id, name')
    if (error) throw new HttpError(502, 'DATABASE_ERROR', `Не удалось прочитать категории: ${error.message}`)
    const names = new Map<string, string>((categories ?? []).map((c) => [c.id as string, c.name as string]))

    const rows = await loadTransactions(client, from, to)
    res.json(computeSummary(rows, names, { from, to }))
  }),
)