import { supabase } from '../lib/supabase'
import type { Account, AccountInput, AccountKind } from '../types/account'

type Row = {
  id: string
  name: string
  kind: string
  initial_balance: number | string
  color: string | null
}

const COLUMNS = 'id, name, kind, initial_balance, color'
const KINDS: AccountKind[] = ['cash', 'card', 'savings', 'other']

const toAccount = (r: Row): Account => ({
  id: r.id,
  name: r.name,
  kind: KINDS.includes(r.kind as AccountKind) ? (r.kind as AccountKind) : 'other',
  initial: Number(r.initial_balance),
  color: r.color,
})

export async function getAccounts(signal: AbortSignal): Promise<Account[]> {
  const { data, error } = await supabase
    .from('accounts')
    .select(COLUMNS)
    .order('created_at')
    .abortSignal(signal)

  if (signal.aborted) throw new DOMException('Запрос отменён', 'AbortError')
  if (error) throw new Error(`Не удалось загрузить счета: ${error.message}`)
  return (data ?? []).map(toAccount)
}

export async function createAccount(input: AccountInput): Promise<void> {
  const { error } = await supabase.from('accounts').insert({
    name: input.name,
    kind: input.kind,
    initial_balance: input.initial,
    color: input.color,
  })
  if (error) throw new Error(`Не удалось создать счёт: ${error.message}`)
}

export async function updateAccount(id: string, input: AccountInput): Promise<void> {
  const { data, error } = await supabase
    .from('accounts')
    .update({
      name: input.name,
      kind: input.kind,
      initial_balance: input.initial,
      color: input.color,
    })
    .eq('id', id)
    .select('id')
  if (error) throw new Error(`Не удалось сохранить счёт: ${error.message}`)
  if (!data || data.length === 0) throw new Error('Нет прав на изменение этого счёта.')
}

export async function deleteAccount(id: string): Promise<void> {
  const { count, error: countError } = await supabase
    .from('transactions')
    .select('id', { count: 'exact', head: true })
    .eq('account_id', id)
  if (countError) throw new Error(`Не удалось проверить связи: ${countError.message}`)
  if (count && count > 0) {
    throw new Error(`По счёту есть операции (${count}). Сначала измените или удалите их.`)
  }

  const { data, error } = await supabase.from('accounts').delete().eq('id', id).select('id')
  if (error) {
    if (error.code === '23503') throw new Error('Счёт связан с операциями, удалить нельзя.')
    throw new Error(`Не удалось удалить счёт: ${error.message}`)
  }
  if (!data || data.length === 0) throw new Error('Нет прав на удаление этого счёта.')
}