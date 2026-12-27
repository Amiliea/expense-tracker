import { supabase } from '../lib/supabase'
import type { Frequency, RecurringRule, RuleInput } from '../types/recurring'
import type { TransactionInput } from '../types/transaction'
import { nextOccurrence } from '../lib/recurrence'
import { toISO } from '../lib/periods'

type Row = {
  id: string
  title: string
  description: string
  type: string
  amount: number | string
  category_id: string
  account_id: string | null
  frequency: string
  start_date: string
  next_date: string
  active: boolean
}

const COLUMNS =
  'id, title, description, type, amount, category_id, account_id, frequency, start_date, next_date, active'

const toRule = (r: Row): RecurringRule => ({
  id: r.id,
  title: r.title,
  description: r.description,
  type: r.type === 'income' ? 'income' : 'expense',
  amount: Number(r.amount),
  category: r.category_id,
  account: r.account_id,
  frequency: r.frequency as Frequency,
  startDate: r.start_date,
  nextDate: r.next_date,
  active: r.active,
})

export async function getRules(): Promise<RecurringRule[]> {
  const { data, error } = await supabase
    .from('recurring_rules')
    .select(COLUMNS)
    .order('next_date')
  if (error) throw new Error(`Не удалось загрузить правила: ${error.message}`)
  return (data ?? []).map(toRule)
}

export async function createRule(input: RuleInput): Promise<void> {
  const { error } = await supabase.from('recurring_rules').insert({
    title: input.title,
    type: input.type,
    amount: input.amount,
    category_id: input.category,
    account_id: input.account,
    frequency: input.frequency,
    start_date: input.startDate,
    next_date: input.startDate,
  })
  if (error) throw new Error(`Не удалось создать правило: ${error.message}`)
}

export async function deleteRule(id: string): Promise<void> {
  const { data, error } = await supabase
    .from('recurring_rules')
    .delete()
    .eq('id', id)
    .select('id')
  if (error) throw new Error(`Не удалось удалить правило: ${error.message}`)
  if (!data || data.length === 0) throw new Error('Нет прав на удаление этого правила.')
}

export async function setRuleActive(rule: RecurringRule, active: boolean): Promise<RecurringRule> {
  let nextDate = rule.nextDate
  if (active) {
    const today = toISO(new Date())
    let guard = 0
    while (nextDate < today && guard < 500) {
      nextDate = nextOccurrence(rule.startDate, nextDate, rule.frequency)
      guard += 1
    }
  }
  const { data, error } = await supabase
    .from('recurring_rules')
    .update({ active, next_date: nextDate })
    .eq('id', rule.id)
    .select('id')
  if (error) throw new Error(`Не удалось обновить правило: ${error.message}`)
  if (!data || data.length === 0) throw new Error('Нет прав на изменение этого правила.')
  return { ...rule, active, nextDate }
}

async function claim(id: string, from: string, to: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('recurring_rules')
    .update({ next_date: to })
    .eq('id', id)
    .eq('next_date', from)
    .eq('active', true)
    .select('id')
  if (error) throw new Error(error.message)
  return !!data && data.length > 0
}

async function unclaim(id: string, claimed: string, original: string): Promise<void> {
  await supabase
    .from('recurring_rules')
    .update({ next_date: original })
    .eq('id', id)
    .eq('next_date', claimed)
}

export type RunResult = { created: number; errors: string[] }

export async function runDueRules(
  createTx: (input: TransactionInput) => Promise<string>,
): Promise<RunResult> {
  const today = toISO(new Date())
  const { data, error } = await supabase
    .from('recurring_rules')
    .select(COLUMNS)
    .eq('active', true)
    .lte('next_date', today)
  if (error) throw new Error(`Не удалось проверить правила: ${error.message}`)

  let created = 0
  const errors: string[] = []

  for (const row of data ?? []) {
    const rule = toRule(row)
    let current = rule.nextDate
    let guard = 0

    while (current <= today && guard < 24) {
      guard += 1
      const next = nextOccurrence(rule.startDate, current, rule.frequency)

      let claimed = false
      try {
        claimed = await claim(rule.id, current, next)
      } catch (e) {
        errors.push(`${rule.title}: ${e instanceof Error ? e.message : 'ошибка'}`)
        break
      }
      if (!claimed) break 
      try {
        await createTx({
          title: rule.title,
          description: rule.description,
          type: rule.type,
          amount: rule.amount,
          date: current,
          category: rule.category,
          account: rule.account,
        })
        created += 1
      } catch (e) {
        await unclaim(rule.id, next, current)
        errors.push(`${rule.title}: ${e instanceof Error ? e.message : 'ошибка'}`)
        break
      }
      current = next
    }
  }

  return { created, errors }
}